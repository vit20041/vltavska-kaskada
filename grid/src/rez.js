/* Náhled elektrárny: řez dílem převzatý ze simulátoru (detail.js, core.js – vkládá grid/build.ps1), jen ke koukání, s živými daty. renderRez(el, id, N, ctx) */
(function () {
  const Dam = (function () {
/*CORE*/
    return { Dam, DAMS_DEF };
  })();
  const C = { '--surface': '#121821', '--surface-2': '#18202b', '--surface-3': '#202a37', '--border': '#222c3a', '--border-2': '#2f3b4d', '--text': '#eef2f7', '--text-2': '#a9b4c2', '--muted': '#8492a6', '--accent': '#4b97ee',
    '--earth-1': '#2a2822', '--earth-2': '#15140f', '--strata': 'rgba(255,255,255,.035)', '--bed': '#6b6352', '--water-1': '#58a7f7', '--water-2': '#123f78', '--water-line': '#9fd0ff', '--conc-1': '#d5dae1', '--conc-2': '#7d8796', '--light': '#ffd166',
    '--s1': '#3987e5', '--s2': '#d95926', '--s3': '#199e70', '--s4': '#c98500', '--s5': '#d55181', '--s7': '#9085e9', '--good': '#2ec05a', '--serious': '#ec835a', '--critical': '#ef5155' };
  let host = null, detId = null, NF = null;
  const dref = {}, spin = {}, spd = {}, SYNC = 260, NS = 'http://www.w3.org/2000/svg', root = { dataset: { theme: 'dark' } };
  const css = k => C[k] || '', clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x, lerp = (a, b, t) => a + (b - a) * t, fmt = (x, d = 0) => NF(x, d), fmtQ = q => fmt(q, q >= 100 ? 0 : 1), ROLE = {};
  const $ = s => s === '#dsvg' ? host : {}, buildDside = () => { }, buildPveSide = () => { }, openUnit = () => { }, unitTxt = x => '≈ ' + fmt(x.P, x.P > 0 && x.P < 9.95 ? 1 : 0) + ' MW';
  const sim = { D: {}, pve: { V: 0, P: 0, Q: 0, head: 0, man: 0 }, opump: { Q: 0, P: 0 }, hourOfDay: 12 };
  for (const d of Dam.DAMS_DEF) { const x = sim.D[d.id] = new Dam.Dam(d); if (d.units.type !== 'F') x.units.forEach(u => u.nb = d.units.nb); }
/*DRAW*/
  // živá data → stav díla. Kudy voda teče, veřejné není: kresba počítá nejdřív s turbínami, přebytek jde přes přeliv, případně výpustmi
  function feed(id, N) {
    const c = N?.dams?.d?.[id], d = sim.D[id], u = d.d.units, p = DAM_P[id]; if (c?.h == null) return false;
    const q = Math.max(0, c.qout ?? 0), mw = damPower(id, N) || 0, n = d.units.length; d.h = c.h;
    d.tw = Math.max(p[1] + p[2] * Math.pow(q, p[3]), (p[0] && N.dams.d[p[0]]?.h) || 0); d.twS = d.tw;
    const qt = mw > 0 ? Math.min(q, p[5]) : 0, run = qt > 0 ? Math.min(n, Math.ceil(qt / u.Qmax - .02) || 1) : 0, rest = q - qt;
    d.units.forEach((x, i) => { x.Q = i < run ? qt / run : 0; x.P = i < run ? mw / run : 0; x.avail = true; });
    d.Qturb = qt; const big = rest > Math.max(5, p[4]) || (qt > 0 && rest > .5); d.Qspill = big ? Math.min(rest, d.spillCap(d.h)) : 0; d.Qoutl = big && d.d.outK > 0 ? rest - d.Qspill : 0; d.Qin = c.qin ?? 0; d.Qout = q;
    return true;
  }
  const EN = [['stálé nadržení', 'dead storage'], ['min. provozní', 'min. operating'], ['max. zásobní', 'max. operating'], ['max. retenční', 'max. flood'], ['pilíř (za řezem)', 'pier (behind section)'], ['sypaná hráz s jádrem · koruna', 'embankment dam with core · crest'], ['koruna', 'crest'], ['přeliv 2×10 m · sklopné klapky ↷', 'spillway 2×10 m · flap gates ↷'], ['klapka ↓', 'gate ↓'], ['spodní výpusti', 'bottom outlets'], ['výpusti', 'outlets'], ['přeliv', 'spillway'], ['vtokový objekt', 'intake tower'], ['vtok ▸', 'intake ▸'], ['min. pro turbíny', 'min. for turbines'], ['podzemní strojovna (kaverna)', 'underground powerhouse (cavern)'], ['strojovna', 'powerhouse'], ['směr toku →', 'flow direction →'], ['dolní voda', 'tailwater'], ['m n.m.', 'm a.s.l.'], ['MVE', 'small hydro'], ['do starého koryta', 'to the old river bed'], ['tlakové šachty', 'pressure shafts'], ['spád až', 'head up to'], ['pod 700', 'below 700'], ['výškově zkráceno', 'vertical scale reduced'], ['přístupová štola', 'access tunnel'], ['odpadní tunel', 'tailrace tunnel'], ['jádro', 'core'],
    ['Kaplanova turbína', 'Kaplan turbine'], ['Francisova turbína', 'Francis turbine'], ['nízký spád · velký průtok · lopatky se natáčejí', 'low head · large flow · adjustable blades'], ['vyšší spád · pevné zakřivené lopatky', 'higher head · fixed curved blades'], ['otáčky stálé (synchronní stroj 50 Hz) · výkon = průtok × spád', 'constant speed (50 Hz synchronous) · power = flow × head'], ['generátor', 'generator'], ['hřídel', 'shaft'], ['rozváděcí lopatky', 'guide vanes'], ['oběžné kolo', 'runner'], ['vrtule s natáčivými lopatkami', 'propeller, adjustable blades'], ['disk, věnec, pevné lopatky', 'crown, band, fixed blades'], ['betonová spirála', 'concrete spiral case'], ['ocelová spirála', 'steel spiral case'], ['savka (difuzor)', 'draft tube']];
  function english(svg) { for (const t of svg.querySelectorAll('text')) { const s = t.textContent; let o = s; for (const [a, b] of EN) if (o.includes(a)) o = o.replace(a, b); if (o !== s) t.textContent = o; } }
  // přečerpávací Štěchovice II: hladina Homole ani chod stroje veřejné nejsou, proto stojí a popisek to říká
  window.renderPve = function (el, N, ctx) {
    NF = ctx.nf; const cs = ctx.lang === 'cs', h = N?.dams?.d?.vrane?.h; for (const k in dref) delete dref[k]; for (const k in spin) { delete spin[k]; delete spd[k]; }
    if (h != null) sim.D.vrane.h = h; sim.pve.V = PVE_DEF.Vmax * .6; sim.pve.P = sim.pve.Q = 0; detId = 'pve';
    el.innerHTML = `<svg class="rez" viewBox="0 0 1000 560" role="img" aria-label="${ctx.label}"></svg>`; const svg = host = el.firstChild; buildPveDetail(); animPve(0);
    svg.querySelectorAll('title').forEach(t => t.remove()); const P = dref.pv, u = dref.units[0]; u.g.style.cursor = '';
    P.tU.textContent = cs ? 'hladina není veřejná' : 'level is not public'; P.wU.setAttribute('opacity', .4); P.dir.textContent = ''; u.lab.textContent = ctx.idle ? (cs ? 'stojí' : 'idle') : (cs ? 'chod není veřejný' : 'status not public'); u.lab2.textContent = ''; if (h == null) P.tD.textContent = '';
    if (!cs) { english(svg); for (const t of svg.querySelectorAll('text')) for (const [a, b] of [['horní nádrž Homole', 'upper reservoir Homole'], ['ocelový přivaděč · spád', 'steel penstock · head'], ['dolní nádrž = zdrž Vrané (pod hrází Štěchovic)', 'lower reservoir = Vrané (below Štěchovice dam)']]) if (t.textContent.includes(a)) t.textContent = t.textContent.replace(a, b); }
  };
  window.renderRez = function (el, id, N, ctx) {
    NF = ctx.nf; if (!feed(id, N)) { el.innerHTML = `<p class="mu">${ctx.lang === 'cs' ? 'Pro tohle dílo teď nejsou data.' : 'No data for this dam now.'}</p>`; return; }
    sim.hourOfDay = ctx.hour; for (const k in dref) delete dref[k]; for (const k in dd) delete dd[k]; for (const k in spin) { delete spin[k]; delete spd[k]; }
    el.innerHTML = `<svg class="rez" viewBox="0 0 1000 560" role="img" aria-label="${ctx.label}"></svg>`; const svg = host = el.firstChild, en = ctx.lang !== 'cs'; detId = id; buildDetail();
    svg.querySelectorAll('title').forEach(t => t.remove()); if (en) english(svg);
    let last = performance.now(); animDetail(0); if (en) english(svg);
    if (!ctx.reduced) (function loop(t) { if (!svg.isConnected || host !== svg) return; const dt = Math.min(.1, Math.max(.001, (t - last) / 1000)); last = t; animDetail(dt); if (en) english(svg); requestAnimationFrame(loop); })(last);
    return sim.D[id];
  };
})();
