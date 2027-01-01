// Sběrný automat pro stránku „Soustava živě“ (energie-zive.html). Node ≥ 20, bez závislostí.
// Spouští ho .github/workflows/grid.yml: běží několik hodin v kuse, každou minutu složí data a uloží je do větve `data`:
//   m/<minuta od 1970>.json  – stav za posledních 24 h (nový název každou minutu obchází pětiminutovou mezipaměť raw.githubusercontent.com)
//   now.json                 – totéž pod stálým názvem (záloha)
//   hist.json                – posledních 7 dní po 15 minutách + nádrže
// Použití: node grid/collect.mjs <složka větve data> [minut běhu]
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { execFileSync, execFile } from 'node:child_process';
import { outages } from './entsoe.mjs';

const OUT = process.argv[2] || 'out', RUN_MIN = +(process.argv[3] || 1);
const MIN = 60e3, DAY = 86400e3, N = 1441;
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const r = (v, d = 0) => v == null || !isFinite(v) ? null : +(+v).toFixed(d);
const sleep = ms => new Promise(f => setTimeout(f, ms));

/* ---------- čas v Praze ---------- */
const fmt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Prague', dateStyle: 'short', timeStyle: 'medium' });
const local = ms => fmt.format(ms).replace(' ', 'T');            // 2027-01-01T22:00:00
const offset = ms => Date.parse(local(ms) + 'Z') - Math.floor(ms / 1000) * 1000;
function midnight(ms) { const d = Date.parse(local(ms).slice(0, 10) + 'T00:00:00Z'); return d - offset(d - offset(ms)); }
const ymd = ms => local(ms).slice(0, 10);

async function get(url, opt = {}, type = 'text') {
  const res = await fetch(url, { ...opt, signal: AbortSignal.timeout(opt.timeout || 25000), headers: { 'User-Agent': 'soustava-zive (GitHub Actions)', ...opt.headers } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res[type]();
}

/* ---------- ČEPS ---------- */
async function ceps(op, from, to, extra = '') {
  const ns = 'https://www.ceps.cz/CepsData/';
  const body = `<?xml version="1.0" encoding="utf-8"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><${op} xmlns="${ns}"><dateFrom>${local(from)}</dateFrom><dateTo>${local(to)}</dateTo>${extra}</${op}></soap:Body></soap:Envelope>`;
  const xml = await get('https://www.ceps.cz/_layouts/CepsData.asmx', { method: 'POST', body, timeout: 40000,
    headers: { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: `"${ns}${op}"` } });
  if (!/<data/.test(xml)) throw new Error(op + ': odpověď bez dat');
  const items = [...xml.matchAll(/<item ([^>]*)\/>/g)].map(m => Object.fromEntries([...m[1].matchAll(/(\w+)="([^"]*)"/g)].map(a => [a[1], a[2]])));
  return items.map(i => ({ t: Date.parse(i.date), v: Array.from({ length: 13 }, (_, k) => i['value' + k] === undefined || i['value' + k] === '' ? null : +i['value' + k]), raw: i }));
}
const AGG = (a, para = '') => `<agregation>${a}</agregation><function>AVG</function><version>RT</version>${para}`;
const BORDERS = { PSE: [1, 2], SEPS: [3, 4], APG: [5, 6], TENNET: [7, 8], HZ50: [9, 10], SUM: [11, 12] };

/* ---------- úložiště minutových řad ---------- */
const S = {};                                      // název → Map(minuta → hodnota)
const put = (name, t, v) => { if (v != null && isFinite(v)) (S[name] ??= new Map()).set(Math.floor(t / MIN), v); };
const series = (name, m0, d) => Array.from({ length: N }, (_, i) => r(S[name]?.get(m0 + i), d));
const prune = m0 => { for (const m of Object.values(S)) for (const k of m.keys()) if (k < m0) m.delete(k); };

const X = { src: {} };                             // pomalejší údaje
let hist = { t: 0, dams: [] }, first = true;

/* ---------- jednotlivé zdroje: každý má vlastní periodu, chyba jednoho nezastaví ostatní ---------- */
const from = now => first ? now - DAY - 5 * MIN : now - 40 * MIN;
const jobs = {
  load: [1, async now => { for (const i of await ceps('Load', from(now), now + 5 * MIN, AGG('MI'))) { put('load', i.t, i.v[2]); if (i.v[1] != null && i.v[2] != null) put('pump', i.t, Math.max(0, i.v[1] - i.v[2])); } return last('load'); }],
  flows: [1, async now => { for (const i of await ceps('CrossborderPowerFlows', from(now), now + 5 * MIN, AGG('MI')))
    for (const [b, [a, p]] of Object.entries(BORDERS)) { put(b, i.t, i.v[a]); put(b + 'p', i.t, i.v[p]); } return last('SUM'); }],
  freq: [1, async now => { for (const i of await ceps('Frekvence', from(now), now + 5 * MIN)) put('freq', i.t, i.v[1]); return last('freq'); }],
  imb: [1, async now => { for (const i of await ceps('AktualniSystemovaOdchylkaCR', from(now), now + 5 * MIN, AGG('MI').replace(/<version>.*/, ''))) put('imb', i.t, i.v[1]); return last('imb'); }],
  re: [2, async now => { for (const i of await ceps('AktualniCenaRE', from(now), now + 5 * MIN)) put('afrr', i.t, i.v[1]); return last('afrr'); }],
  gen: [3, async now => { const a = now - DAY - 15 * MIN; const g = await ceps('Generation', a, now, AGG('QH', '<para1>all</para1>'));
    X.gen = { t: g.map(i => i.t / MIN), s: ['coal', 'gas', 'nuclear', 'hydro', 'pumped', 'other', 'industrial', 'wind', 'solar'].reduce((o, k, n) => (o[k] = g.map(i => r(i.v[n + 1])), o), {}) };
    return g.at(-1)?.t; }],
  plan: [15, async now => { const g = await ceps('GenerationPlan', midnight(now), midnight(now) + DAY * 2 - MIN, AGG('QH')); X.plan = { t: g.map(i => i.t / MIN), v: g.map(i => r(i.v[1])) }; return now; }],
  co2: [5, async now => { const g = (await ceps('Emise', now - DAY - 15 * MIN, now, AGG('QH'))).filter(i => i.v[1] != null); X.co2 = { t: g.map(i => i.t / MIN), v: g.map(i => r(i.v[1])) }; return g.at(-1)?.t; }],
  nprice: [60, neighbours], fc: [60, forecast],
  imbPrice: [5, async now => { const g = await ceps('OdhadovanaCenaOdchylky', midnight(now), now), m = midnight(now);
    let a = g.map((i, n) => ({ t: m + n * 15 * MIN, v: i.v[2], iv: i.raw.value15 })); while (a.length && !a.at(-1).v) a.pop();   // poslední nula = ještě nevyčísleno
    X.imbPrice = a.length ? { v: r(a.at(-1).v), iv: a.at(-1).iv, day: a.map(x => r(x.v)), t0: m / MIN } : X.imbPrice; return a.length ? a.at(-1).t + 15 * MIN : null; }],
  price: [10, async now => { const o = []; for (const d of [midnight(now), midnight(now + DAY)]) { const p = await otePrice(d); if (p) o.push(p); }
    if (!o.length) throw new Error('OTE bez cen'); X.price = o; return now; }],
  fx: [60, async now => { const t = await get('https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/denni_kurz.txt');
    const m = t.match(/\|EUR\|([\d,]+)/); if (!m) throw new Error('kurz nenalezen'); X.fx = { eur: +m[1].replace(',', '.'), date: t.split(' ')[0] }; return now; }],
  outages: [15, async now => { X.outages = await outages(process.env.ENTSOE_TOKEN, now); return now; }],
  wx: [5, weather], warn: [5, warnings], wind: [30, windGrid], dams: [10, damsJob], hist: [15, history],
};
if (!process.env.ENTSOE_TOKEN) delete jobs.outages;   // bez bezplatného klíče ENTSO-E se odstávky nesbírají
const last = n => { const k = S[n] && [...S[n].keys()].sort((a, b) => b - a)[0]; return k ? k * MIN : null; };

async function otePrice(day) {
  const j = await get(`https://www.ote-cr.cz/cs/kratkodobe-trhy/elektrina/denni-trh/@@chart-data?report_date=${ymd(day + 12 * 3600e3)}`, {}, 'json');
  const l = (j.data?.dataLine || []).find(d => /^15min cena/.test(d.title)); if (!l?.point?.length) return null;
  return { t0: day / MIN, v: l.point.map(p => r(p.y, 2)) };
}

// ceny sousedů: SMARD.de (Bundesnetzagentur, CC BY 4.0), řady podle dokumentace bundesAPI/smard-api; Slovensko tam není
const SMARD = { 'DE-LU': 4169, AT: 4170, PL: 257, HU: 262 };
async function neighbours(now) {
  const out = {}, a = midnight(now), U = 'https://www.smard.de/app/chart_data/';
  const res = await Promise.allSettled(Object.entries(SMARD).map(async ([z, id]) => {
    const ix = (await get(`${U}${id}/DE/index_quarterhour.json`, {}, 'json')).timestamps.filter(t => t < a + 2 * DAY).slice(-2), o = { t: [], v: [] };
    for (const w of ix) for (const [t, v] of (await get(`${U}${id}/DE/${id}_DE_quarterhour_${w}.json`, {}, 'json')).series) if (t >= a && v != null) { o.t.push(t / MIN); o.v.push(r(v, 2)); }
    if (o.t.length) out[z] = o;
  }));
  if (!Object.keys(out).length) throw new Error('ceny sousedů nedostupné: ' + (res.find(x => x.reason)?.reason?.message || 'prázdné řady'));
  X.nprice = out; return now;
}
// předpověď slunečního svitu a větru: průměr šesti míst v Česku
async function forecast(now) {
  const a = await get('https://api.open-meteo.com/v1/forecast?latitude=50.1,49.75,49.0,50.2,49.2,49.8&longitude=14.4,13.4,14.5,15.8,16.6,18.2&hourly=shortwave_radiation,wind_speed_100m,temperature_2m&wind_speed_unit=ms&forecast_days=3', {}, 'json');
  const h = a[0].hourly.time.map(t => Date.parse(t + 'Z') / MIN), m = (k, d) => h.map((_, i) => r(a.reduce((s, p) => s + p.hourly[k][i], 0) / a.length, d));
  X.fc = { t: h, sun: m('shortwave_radiation', 0), wind: m('wind_speed_100m', 1), T: m('temperature_2m', 1) }; return now;
}

const STN = [['praha', '0-20000-0-11518'], ['plzen', '0-20000-0-11450'], ['cb', '0-20000-0-11546'], ['hk', '0-203-0-11649'], ['brno', '0-20000-0-11723'], ['ostrava', '0-203-0-11790']];
async function weather(now) {
  const out = {}; let tm = 0;
  await Promise.all(STN.map(async ([id, wsi]) => {
    for (const d of [now, now - DAY]) {
      try {
        const j = await get(`https://opendata.chmi.cz/meteorology/climate/now/data/10m-${wsi}-${new Date(d).toISOString().slice(0, 10).replace(/-/g, '')}.json`, {}, 'json');
        const o = {}; for (const [, el, dt, v] of j.data.data.values) if (['T', 'F', 'D', 'Fmax', 'H', 'P', 'SRA10M'].includes(el) && v !== '' && v != null) { const t = Date.parse(dt); if (!o[el] || o[el].t < t) o[el] = { t, v }; }
        if (!o.T) continue;
        const g = e => o[e] && o.T.t - o[e].t <= 20 * MIN ? o[e].v : null;
        out[id] = { t: o.T.t / MIN, T: o.T.v, F: g('F'), D: g('D'), G: g('Fmax'), H: g('H'), P: g('P'), R: g('SRA10M') }; tm = Math.max(tm, o.T.t); return;
      } catch (e) { if (d !== now) log('ČHMÚ', id, e.message); }
    }
  }));
  if (!tm) throw new Error('žádná stanice'); X.wx = { ...X.wx, ...out }; return tm;
}

async function warnings(now) {
  const x = await get('https://vystrahy-cr.chmi.cz/data/XOCZ50_OKPR.xml'); if (!/<alert/.test(x)) throw new Error('neplatné CAP');
  const tag = (s, t) => (s.match(new RegExp(`<${t}>([^<]*)</${t}>`)) || [])[1] || '';
  const inf = x.split('<info>').slice(1).map(s => ({ lang: tag(s, 'language'), ev: tag(s, 'event'), sev: tag(s, 'severity'), on: Date.parse(tag(s, 'onset')), ex: Date.parse(tag(s, 'expires')) || null,
    none: /<responseType>None</.test(s), desc: tag(s, 'description').slice(0, 400), area: [...new Set([...s.matchAll(/<areaDesc>([^<]*)</g)].map(m => m[1]))] }));
  const out = [];
  inf.forEach((w, i) => { if (w.lang !== 'cs' || w.none || (w.ex && w.ex < now)) return; const en = inf[i + 1]?.lang?.startsWith('en') ? inf[i + 1].ev : w.ev; const { lang, none, ...o } = w; out.push({ ...o, en }); });
  X.warn = out; X.warnSent = Date.parse(tag(x, 'sent')); return now;
}

async function windGrid() {
  const la = [], lo = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) { la.push((48.4 + i * 0.56).toFixed(2)); lo.push((11.8 + j * 1.04).toFixed(2)); }
  const a = await get(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,wind_speed_10m,wind_direction_10m,cloud_cover&wind_speed_unit=ms`, {}, 'json');
  const c = k => a.map(p => r(p.current[k], k === 'cloud_cover' ? 0 : 1)), t = Date.parse(a[0].current.time + 'Z');
  X.wind = { t: t / MIN, lat0: 48.4, dlat: 0.56, ny: 6, lon0: 11.8, dlon: 1.04, nx: 8, s: c('wind_speed_10m'), d: c('wind_direction_10m'), c: c('cloud_cover'), T: c('temperature_2m') }; return t;
}

function addDam(t, d) { if (!hist.dams.some(x => x.t === t)) { hist.dams.push({ t, d }); hist.dams.sort((a, b) => a.t - b.t); hist.dams = hist.dams.filter(x => x.t > Date.now() - 8 * DAY); } }
async function damsJob() {
  const f = path.resolve(OUT, '..', 'pvl.tmp.json');
  await promisify(execFile)(process.execPath, ['fetch_pvl.mjs', f], { timeout: 110000 });
  const j = JSON.parse(fs.readFileSync(f, 'utf8')); X.dams = { t: j.tMs / MIN, d: j.dams, praha: j.praha, now: j.now };
  addDam(j.tMs, j.dams); X.damDay = hist.dams.filter(x => x.t > j.tMs - DAY * 1.05).map(x => [x.t / MIN, Object.fromEntries(Object.entries(x.d).map(([k, v]) => [k, [v.h, v.qin, v.qout]]))]);
  return j.tMs;
}

async function history(now) {
  const a = midnight(now) - 7 * DAY, h = { t: now, t0: a / MIN, step: 15, dams: hist.dams };
  const n = Math.ceil((now - a) / (15 * MIN)), arr = () => Array(n).fill(null), set = (k, t, v, d = 0) => { const i = Math.round((t - a) / (15 * MIN)); if (i >= 0 && i < n) (h[k] ??= arr())[i] = r(v, d); };
  for (const i of await ceps('Load', a, now, AGG('QH'))) { set('load', i.t, i.v[2]); if (i.v[1] != null && i.v[2] != null) set('pump', i.t, Math.max(0, i.v[1] - i.v[2])); }   // čerpání = spotřeba s čerpáním − bez něj
  for (const i of await ceps('Generation', a, now, AGG('QH', '<para1>all</para1>'))) ['coal', 'gas', 'nuclear', 'hydro', 'pumped', 'other', 'industrial', 'wind', 'solar'].forEach((k, q) => set(k, i.t, i.v[q + 1]));
  for (const i of await ceps('CrossborderPowerFlows', a, now, AGG('QH'))) for (const [b, [c]] of Object.entries(BORDERS)) set(b, i.t, i.v[c]);
  for (const i of await ceps('AktualniSystemovaOdchylkaCR', a, now, AGG('QH').replace(/<version>.*/, ''))) set('imb', i.t, i.v[1], 1);
  hist.price ??= {};
  for (let d = a; d < now + DAY; d = midnight(d + 1.5 * DAY)) { const k = ymd(d); if (!hist.price[k]) { const p = await otePrice(d).catch(() => null); if (p) hist.price[k] = p; await sleep(300); } }
  for (const k in hist.price) if (hist.price[k].t0 * MIN < a) delete hist.price[k];
  h.price = hist.price; hist = h; fs.writeFileSync(path.join(OUT, 'hist.json'), JSON.stringify(h)); return now;
}

/* ---------- hlavní smyčka ---------- */
const git = (...a) => execFileSync('git', a, { cwd: OUT, stdio: 'pipe' });
function publish(now) {
  const m = Math.floor(now / MIN), m0 = m - N + 1; prune(m0);
  const o = { v: 1, at: now, t0: m0, load: series('load', m0), pump: series('pump', m0), freq: series('freq', m0, 3), imb: series('imb', m0), afrr: series('afrr', m0, 1), flows: {}, ...X };
  for (const b of Object.keys(BORDERS)) o.flows[b] = { a: series(b, m0), p: series(b + 'p', m0) };
  const s = JSON.stringify(o), dir = path.join(OUT, 'm'); fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (parseInt(f) < m - 15) fs.unlinkSync(path.join(dir, f));
  fs.writeFileSync(path.join(dir, m + '.json'), s); fs.writeFileSync(path.join(OUT, 'now.json'), s);
  if (!fs.existsSync(path.join(OUT, '.git'))) return s.length;
  git('add', '-A'); git('commit', '-q', '--amend', '--allow-empty', '-m', 'Data soustavy ' + local(now)); git('push', '-q', '-f', 'origin', 'HEAD:data');
  return s.length;
}

fs.mkdirSync(OUT, { recursive: true });
try { const h = JSON.parse(fs.readFileSync(path.join(OUT, 'hist.json'), 'utf8')); hist = h; } catch { log('bez předchozí historie'); }
hist.dams ??= [];
try { // doplnění nádrží z trvalého archivu PVL
  const [head, ...rows] = fs.readFileSync('live/nadrze-archiv.csv', 'utf8').trim().split(/\r?\n/).map(l => l.split(','));
  for (const c of rows) { const d = {}; head.forEach((k, i) => { const m = k.match(/^(\w+)_(h|V|qin|qout)$/); if (m) (d[m[1]] ??= {})[m[2]] = c[i] === '' ? null : +c[i]; }); if (+c[1] > Date.now() - 8 * DAY) addDam(+c[1], d); }
} catch (e) { log('archiv nádrží', e.message); }

// pomalé úlohy po prvním kole nezdržují minutový zápis
const SLOW = new Set(['dams', 'hist', 'nprice', 'fc', 'wind', 'wx', 'price', 'outages']); let round = 0;
const end = Date.now() + RUN_MIN * MIN, next = {}; let fails = 0;
do {
  const now = Date.now(), due = Object.keys(jobs).filter(k => now >= (next[k] || 0));
  await Promise.all(due.map(k => { const p = run(k); return k === 'nprice' || (round && SLOW.has(k)) ? null : p; })); round++;
  async function run(k) {
    const s = X.src[k] ??= {}; next[k] = Infinity;
    try { const t = await jobs[k][1](now); s.ok = Date.now(); s.t = t || s.t || null; delete s.err; next[k] = now + jobs[k][0] * MIN - 15e3; }
    catch (e) { s.err = String(e.message).split('\n')[0].slice(0, 120); next[k] = now + Math.min(3, jobs[k][0]) * MIN - 15e3; log('chyba', k, s.err); }
  }
  if (S.load?.size > 60 && S.SUM?.size > 60 && S.freq?.size > 60) first = false;
  try { const n = publish(Date.now()); fails = 0; log('uloženo', n, 'B', due.join(' ')); }
  catch (e) { log('publikace selhala', String(e.stderr || e.message).replace(/x-access-token:[^@]*/g, '***').slice(0, 300)); if (++fails > 10) process.exit(1); }
  const wait = MIN - ((Date.now() - 20e3) % MIN); if (Date.now() + wait < end) await sleep(wait); else break;
} while (Date.now() < end);
log('konec běhu');
