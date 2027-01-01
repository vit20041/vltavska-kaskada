// Odstávky výroby v ČR z ENTSO-E Transparency Platform (REST API). Node ≥ 20 i prohlížeč, bez závislostí.
// Použití: const list = await outages(token, Date.now());
// Názvy prvků podle schémat IEC 62325-451-6 outagedocument 3.0 (starší) a 4.x (novější).
const API = 'https://web-api.tp.entsoe.eu/api', ZONE = '10YCZ-CEPS-----N';
const PAGE = 200, MAX_OFFSET = 4800, DAY = 86400e3;
const FUEL = { B14: 'nuclear', B02: 'coal', B05: 'coal', B04: 'gas', B10: 'pumped', B11: 'hydro', B12: 'hydro', B16: 'solar', B18: 'wind', B19: 'wind' };
// slovní význam kódu, když zpráva nemá vlastní text
const REASON = { B18: 'Failure', B19: 'Foreseen maintenance', B20: 'Shutdown' };

/* ---------- ZIP (přes centrální adresář) ---------- */
export async function unzip(buf) {
  const v = new DataView(buf), dec = new TextDecoder(), out = [];
  let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;     // konec centrálního adresáře (za ním smí být komentář)
  if (e < 0) throw new Error('ENTSO-E: poškozený ZIP');
  let p = v.getUint32(e + 16, true);
  for (let n = v.getUint16(e + 10, true); n > 0; n--) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('ENTSO-E: poškozený adresář ZIP');
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nameLen = v.getUint16(p + 28, true);
    const name = dec.decode(new Uint8Array(buf, p + 46, nameLen)), loc = v.getUint32(p + 42, true);
    p += 46 + nameLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    if (!/\.xml$/i.test(name)) continue;
    // délky názvu a doplňku se v místní hlavičce mohou lišit od adresáře
    const data = new Uint8Array(buf, loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true), size);
    if (method !== 0 && method !== 8) throw new Error('ENTSO-E: nepodporovaná komprese ZIP');
    const text = method === 0 ? dec.decode(data)
      : await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    out.push({ name, text });
  }
  return out;
}

/* ---------- XML ---------- */
const unesc = s => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(lt|gt|quot|apos|amp));/gi, (_, h, d, n) =>
  n ? { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[n.toLowerCase()] : String.fromCodePoint(h ? parseInt(h, 16) : +d));
// obsahy všech prvků daného jména (jmenný prostor s předponou i bez ní)
const blocks = (x, name) => [...x.matchAll(new RegExp(`<((?:[\\w-]+:)?${name.replace(/\./g, '\\.')})(?:\\s[^>]*)?>([\\s\\S]*?)</\\1\\s*>`, 'g'))].map(m => m[2]);
const val = (x, ...names) => { for (const n of names) { const b = blocks(x, n)[0]; if (b?.trim()) return unesc(b.trim()); } return ''; };
const num = s => s !== '' && isFinite(s) ? +s : null;
const time = s => { if (!s) return null; const t = Date.parse(/(Z|[+-]\d\d:?\d\d)$/.test(s) ? s : s + 'Z'); return isNaN(t) ? null : t; };
const dateTime = (x, w) => { const d = val(x, w + '_DateAndOrTime.date').replace(/Z$/, ''); return d ? time(`${d}T${val(x, w + '_DateAndOrTime.time') || '00:00:00Z'}`) : null; };
const interval = x => { const i = blocks(x, 'timeInterval')[0] || ''; return [time(val(i, 'start')), time(val(i, 'end'))]; };

// začátek k-tého kroku od t0; rozlišení ISO 8601 (PT1M, PT60M, P1D, P7D, P1M, P1Y)
function step(t0, res, k) {
  const m = /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(res);
  if (!m) return t0;
  const [Y, M, D, h, mi, s] = m.slice(1).map(a => +(a || 0)), d = new Date(t0);
  if (Y || M) d.setUTCMonth(d.getUTCMonth() + k * (12 * Y + M));
  return +d + k * (D * DAY + h * 3600e3 + mi * 60e3 + s * 1e3);
}

function reasonText(x) {
  const parts = blocks(x, 'Reason').map(r => val(r, 'text') || REASON[val(r, 'code')] || '').filter(Boolean);
  return [...new Set(parts)].join('; ').replace(/\s+/g, ' ');
}

// Jeden dokument → {mrid, rev, status, created, items}; items.segs = úseky [od, do, dostupný výkon MW]
export function parseDoc(xml) {
  const root = blocks(xml, 'Unavailability_MarketDocument')[0];
  if (root === undefined) return null;
  const head = root.replace(/<((?:[\w-]+:)?TimeSeries)(?:\s[^>]*)?>[\s\S]*?<\/\1\s*>/g, '');
  const whole = interval(blocks(head, 'unavailability_Time_Period.timeInterval').map(i => `<timeInterval>${i}</timeInterval>`)[0] || '');
  const P = 'production_RegisteredResource.', S = P + 'pSRType.powerSystemResources.';
  const items = blocks(root, 'TimeSeries').map(ts => {
    const segs = [];
    for (const per of blocks(ts, 'Available_Period')) {
      const [a, b] = interval(per), res = val(per, 'resolution');
      if (a == null || b == null) continue;
      const pts = blocks(per, 'Point').map(q => [+val(q, 'position'), num(val(q, 'quantity'))]).sort((u, w) => u[0] - w[0]);
      // vynechané pozice (curveType A03) znamenají, že platí předchozí hodnota
      pts.forEach(([pos, q], i) => {
        const s = step(a, res, pos - 1), t = i + 1 < pts.length ? step(a, res, pts[i + 1][0] - 1) : b;
        if (t > s) segs.push([s, t, q]);
      });
      if (!pts.length) segs.push([a, b, null]);
    }
    segs.sort((u, w) => u[0] - w[0]);
    const plant = val(ts, P + 'name'), psr = val(ts, S + 'name');
    return {
      unit: psr || plant || val(ts, S + 'mRID', P + 'mRID'), plant: plant || val(ts, P + 'location.name') || psr,
      unitId: val(ts, S + 'mRID'), plantId: val(ts, P + 'mRID'),
      fuel: FUEL[val(ts, P + 'pSRType.psrType')] || 'other',
      nominal: num(val(ts, S + 'nominalP', 'installed_Quantity.quantity')),
      planned: val(ts, 'businessType') === 'A53',
      from: dateTime(ts, 'start') ?? segs[0]?.[0] ?? whole[0],
      to: dateTime(ts, 'end') ?? (segs.length ? Math.max(...segs.map(s => s[1])) : whole[1]),
      segs, reason: (reasonText(ts) || reasonText(head)).slice(0, 200),
    };
  });
  return { mrid: val(head, 'mRID'), rev: +val(head, 'revisionNumber') || 0, status: val(blocks(head, 'docStatus')[0] || '', 'value'),
    created: time(val(head, 'createdDateTime')) || 0, items };
}

/* ---------- výběr a sloučení ---------- */
// docs: [{type: 'A80' | 'A77', ...parseDoc}]
export function select(docs, now) {
  const last = new Map();
  for (const d of docs) {
    const k = d.type + d.mrid, o = last.get(k);
    if (!o || d.rev > o.rev || (d.rev === o.rev && d.created > o.created)) last.set(k, d);
  }
  const rows = new Map();
  // nejdřív bloky (A80), pak výrobny (A77); ve skupině novější dokumenty
  // zrušené se vyřazují až po výběru poslední revize, jinak by ožila ta předchozí
  const live = [...last.values()].filter(d => d.status !== 'A09' && d.status !== 'A13')
    .sort((a, b) => (a.type === 'A80' ? 0 : 1) - (b.type === 'A80' ? 0 : 1) || b.created - a.created);
  for (const d of live) for (const it of d.items) {
    if (it.from == null || it.to == null || it.to <= now) continue;
    let from = it.from, seg = it.segs.find(s => s[0] <= now && now < s[1]);
    const active = from <= now && (!!seg || !it.segs.length);
    if (!active) {
      seg = it.segs.find(s => s[0] > now);
      if (seg && from <= now) from = seg[0];                     // přestávka mezi úseky: platí začátek dalšího
      else if (!seg && from <= now) continue;                    // všechny úseky už skončily
    }
    const avail = seg ? seg[2] : null;
    const key = `${it.unit.toLowerCase().replace(/\s+/g, ' ')}|${from}|${it.to}`;
    if (!rows.has(key)) rows.set(key, { ...it, from, avail, active, type: d.type, out: it.nominal != null && avail != null ? Math.max(0, it.nominal - avail) : null });
  }
  const all = [...rows.values()], same = (a, b) => a && b && a.toLowerCase() === b.toLowerCase();
  // výrobna (A77) se vynechá, když tutéž odstávku už pokrývají její bloky (A80)
  const keep = all.filter(r => {
    if (r.type !== 'A77') return true;
    const u = all.filter(x => x.type === 'A80' && x.from === r.from && x.to === r.to && (same(x.plantId, r.plantId) || same(x.plant, r.plant)));
    return !u.length || (r.out != null && u.every(x => x.out != null) && u.reduce((s, x) => s + x.out, 0) < r.out - 1);
  });
  return keep.sort((a, b) => (b.out ?? -1) - (a.out ?? -1) || a.from - b.from)
    .map(({ unit, plant, fuel, nominal, avail, planned, from, to, active, reason }) => ({ unit, plant, fuel, nominal, avail, planned, from, to, active, reason }));
}

/* ---------- stahování ---------- */
const stamp = ms => new Date(ms).toISOString().replace(/\D/g, '').slice(0, 12);

async function page(token, type, now, offset) {
  const q = new URLSearchParams({ securityToken: token, documentType: type, BiddingZone_Domain: ZONE, periodStart: stamp(now), periodEnd: stamp(now + 7 * DAY), offset });
  let res, buf;
  // chyba fetch může nést adresu i s tokenem, proto se dál předává jen její druh
  try { res = await fetch(`${API}?${q}`, { signal: AbortSignal.timeout(60000) }); buf = await res.arrayBuffer(); }
  catch (e) { throw new Error(`ENTSO-E ${type}: ${e?.name === 'TimeoutError' ? 'vypršel čas' : 'chyba spojení'}`); }
  const sig = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
  if (res.ok && sig[0] === 0x50 && sig[1] === 0x4b) return (await unzip(buf)).map(f => f.text);
  const text = new TextDecoder().decode(buf);
  if (/<(?:[\w-]+:)?Acknowledgement_MarketDocument/.test(text)) {
    const code = val(blocks(text, 'Reason')[0] || '', 'code');
    // 999 je „žádná data“, u chybného dotazu (HTTP 400) ale i obecná chyba
    if (code === '999' && (res.ok || /no matching data/i.test(text))) return [];
    throw new Error(`ENTSO-E ${type}: HTTP ${res.status}, odmítnuto (kód ${/^\w{1,5}$/.test(code) ? code : '?'})`);
  }
  if (!res.ok) throw new Error(`ENTSO-E ${type}: HTTP ${res.status}${res.status === 401 ? ' (neplatný token)' : ''}`);
  if (/<(?:[\w-]+:)?Unavailability_MarketDocument/.test(text)) return [text];
  throw new Error(`ENTSO-E ${type}: nečekaná odpověď`);
}

export async function outages(token, now = Date.now()) {
  if (!token) throw new Error('ENTSO-E: chybí token');
  const docs = [];
  for (const type of ['A80', 'A77']) {
    for (let offset = 0; offset <= MAX_OFFSET; offset += PAGE) {
      const xmls = await page(token, type, now, offset);
      for (const x of xmls) { const d = parseDoc(x); if (d) docs.push({ type, ...d }); }
      if (xmls.length < PAGE) break;
    }
  }
  return select(docs, now);
}
