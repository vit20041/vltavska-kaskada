/* Vltavská kaskáda – schematický stupňovitý podélný profil (SVG). Globální funkce renderVltava(el, N, ctx). */
(function () {
  'use strict';
  // id, název, stálé nadržení, hladina zásobního prostoru, relativní výška stupně (jen schéma, ne měřítko)
  var DAMS = [
    ['lipno1', 'Lipno I', 716.10, 724.90, 18],
    ['lipno2', 'Lipno II', 557.60, 562.70, 9],
    ['hnevkovice', 'Hněvkovice', 364.60, 370.10, 12],
    ['korensko', 'Kořensko', 347.80, 352.60, 8],
    ['orlik', 'Orlík', 329.60, 349.90, 26],
    ['kamyk', 'Kamýk', 282.10, 284.60, 8],
    ['slapy', 'Slapy', 246.60, 270.60, 24],
    ['stechovice', 'Štěchovice', 215.80, 219.40, 13],
    ['vrane', 'Vrané', 199.10, 200.10, 8]
  ];
  window.VDAMS = DAMS;
  var T = {
    cs: { title: 'Podélný profil Vltavské kaskády', pct: '% = poloha hladiny v zásobním rozpětí', io: 'denní přítok → odtok teď v m³/s, MW je odhad',
      ch: 'změna za ', prague: 'Praha', level: 'hladina', fill: 'naplnění rozpětí', inn: 'denní přítok', out: 'odtok', nod: 'bez dat', asl: 'm n. m.' },
    en: { title: 'Longitudinal profile of the Vltava cascade', pct: '% = level within the operating range', io: 'daily inflow → outflow now in m³/s, MW estimated',
      ch: 'change over ', prague: 'Prague', level: 'level', fill: 'range filled', inn: 'daily inflow', out: 'outflow', nod: 'no data', asl: 'm a.s.l.' }
  };
  var CSS =
    '.vlt-svg{display:block;font-family:inherit;font-variant-numeric:tabular-nums}' +
    '.vlt-svg text{fill:var(--mu,#8ba0aa);text-anchor:middle}' +
    '.vlt-svg .vlt-tx{fill:var(--tx,#eef4f6)}.vlt-svg .vlt-b{font-weight:600}' +
    '.vlt-svg .vlt-cap{text-anchor:end}' +
    '.vlt-dam{cursor:pointer;outline:none}' +
    '.vlt-hit{fill:#fff;fill-opacity:0;stroke:transparent;stroke-width:1.5;transition:fill-opacity .15s,stroke .15s}' +
    '.vlt-dam:hover .vlt-hit{fill-opacity:.055;stroke:rgba(255,255,255,.14)}' +
    '.vlt-dam:focus-visible .vlt-hit{fill-opacity:.07;stroke:#6cc4ff}' +
    '.vlt-fl{fill:none;stroke:#d9f1ff;stroke-linecap:round;animation:vlt-run linear infinite}' +
    '.vlt-still{animation:none}' +
    '@keyframes vlt-run{to{stroke-dashoffset:-22}}';
  var uid = 0;

  function num(v) { return typeof v === 'number' && isFinite(v) ? v : null; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function r(v) { return Math.round(v * 10) / 10; }

  // změna hladiny mezi prvním a posledním platným záznamem; null při rozpětí pod 12 h
  function change(day, id) {
    var a = null, b = null;
    (Array.isArray(day) ? day : []).forEach(function (row) {
      var rec = row && row[1] && row[1][id], h = rec ? num(rec[0]) : null;
      if (h === null || num(row[0]) === null) return;
      if (!a || row[0] < a.t) a = { t: row[0], h: h };
      if (!b || row[0] > b.t) b = { t: row[0], h: h };
    });
    if (!a || b.t - a.t < 720) return null;
    return { cm: Math.round((b.h - a.h) * 100), hrs: Math.round((b.t - a.t) / 60) };
  }

  function bind(el) {
    if (el.__vlt) return;
    el.__vlt = { id: 'vlt' + (++uid), ctx: null };
    function hit(e) {
      var g = e.target.closest && e.target.closest('.vlt-dam');
      return g && el.contains(g) ? g.getAttribute('data-id') : null;
    }
    el.addEventListener('click', function (e) {
      var id = hit(e), c = el.__vlt.ctx;
      if (id && c && c.open) c.open(id);
    });
    el.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var id = hit(e), c = el.__vlt.ctx;
      if (!id) return;
      e.preventDefault();
      if (!e.repeat && c && c.open) c.open(id);
    });
  }

  window.renderVltava = function (el, N, ctx) {
    if (!el) return;
    ctx = ctx || {};
    if (!document.getElementById('vlt-css')) {
      var st = document.createElement('style');
      st.id = 'vlt-css'; st.textContent = CSS; document.head.appendChild(st);
    }
    bind(el);
    el.__vlt.ctx = ctx;
    var L = T[ctx.lang === 'en' ? 'en' : 'cs'], pre = el.__vlt.id;
    var nf = ctx.nf || function (v, d) { return v.toFixed(d); };
    function val(v, d) { return v === null ? '–' : nf(v, d); }
    function flow(v) { return val(v, v !== null && Math.abs(v) >= 100 ? 0 : 1).replace(/^-/, '−'); }

    var old = el.querySelector('.vlt-svg'), scroll = el.scrollLeft;
    var act = old && old.contains(document.activeElement) ? document.activeElement.getAttribute('data-id') : null;
    var cs = getComputedStyle(el);
    var cw = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    if (!(cw > 0)) cw = 620;
    var narrow = cw < 590, W = narrow ? 640 : Math.floor(cw);
    el.style.overflowX = narrow ? 'scroll' : 'hidden';
    el.style.overflowY = 'hidden';
    if (narrow) { el.style.scrollbarWidth = 'thin'; el.style.scrollbarColor = 'rgba(139,160,170,.45) transparent'; }
    var H = Math.floor(el.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0));
    if (!(H >= 120)) H = 230;
    H = Math.max(170, H);

    var cwid = W / 10;
    var fs = Math.max(11, Math.min(16, cwid * 0.178, H / 20)), lh = fs * 1.32;
    var yTxt = H - 4 - 4 * lh;                 // účaří prvního řádku popisků
    var bot = yTxt - lh - 2;                   // spodní okraj kresby
    var top = fs + 8, tail = Math.max(13, (bot - top) * 0.11), sum = 0, i;
    for (i = 0; i < 9; i++) sum += DAMS[i][4];
    var k = Math.max(0.3, (bot - top - tail - 5) / sum);

    var C = [], B = [], G = [], y = top;       // koruna, dno u hráze, dno na začátku zdrže
    for (i = 0; i < 9; i++) {
      C[i] = y; G[i] = y + tail; B[i] = G[i] + DAMS[i][4] * k; y = B[i] - tail;
    }
    var wall = Math.max(4, cwid * 0.07);
    function up(j) { return (j + 1) * cwid - wall - 3; }   // návodní líc
    // sahá vzdutí další zdrže až k patě této hráze?
    function reach(j) {
      if (j > 8) return true;
      var d = DAMS[j], h = num((data[d[0]] || {}).h);
      if (h === null) return false;
      var p = Math.max(0, Math.min(1, (h - d[2]) / (d[3] - d[2])));
      return C[j] + 3 + (1 - p) * (B[j] - 7 - C[j]) <= G[j];
    }
    var day = N && N.damDay, data = (N && N.dams && N.dams.d) || {}, hrs = null;
    var water = '', walls = '', jets = '', hits = '', txt = '';

    // terén
    var bed = 'M0,' + r(G[0]);
    for (i = 0; i < 9; i++) bed += 'L' + r(up(i)) + ',' + r(B[i]) + 'L' + r((i + 1) * cwid) + ',' + r(B[i]);
    bed += 'L' + W + ',' + r(B[8] + 2);
    var ground = '<path d="' + bed + 'L' + W + ',' + r(bot + 2) + 'L0,' + r(bot + 2) + 'Z" fill="url(#' + pre + 'g)"/>' +
      '<path d="' + bed + '" fill="none" stroke="#8ba0aa" stroke-opacity=".38"/>';

    DAMS.forEach(function (d, j) {
      var id = d[0], rec = data[id] || {}, h = num(rec.h), qi = num(rec.qin), qo = num(rec.qout);
      var p = h === null ? null : Math.max(0, Math.min(1, (h - d[2]) / (d[3] - d[2])));
      var x0 = j * cwid, xr = up(j), cx = x0 + cwid / 2, hd = B[j] - C[j], full = C[j] + 3, dead = 4;
      if (p !== null) {
        var ys = full + (1 - p) * (B[j] - dead - full);
        // hladina protne dno tam, kde končí vzdutí
        var xs = ys <= G[j] ? x0 : x0 + (xr - x0) * (ys - G[j]) / (B[j] - G[j]);
        water += '<path d="M' + r(xs) + ',' + r(ys) + 'H' + r(xr) + 'V' + r(B[j]) + 'L' + r(x0) + ',' + r(G[j]) +
          (xs > x0 ? '' : 'V' + r(ys)) + 'Z" fill="url(#' + pre + 'w)"/>' +
          '<path d="M' + r(xs) + ',' + r(ys) + 'H' + r(xr) + '" stroke="#a9dcff" stroke-width="1.3"/>';
        // suchý začátek zdrže: řeka teče po dně
        if (xs > x0) water += '<path d="M' + r(x0) + ',' + r(G[j] - 1) + 'L' + r(xs) + ',' + r(ys - 1) + '" stroke="#3fa9ff" stroke-width="2"/>';
      }
      // čárka plné hladiny
      water += '<path d="M' + r(x0 + cwid * 0.3) + ',' + r(full) + 'H' + r(xr) + '" stroke="#8ba0aa" stroke-opacity=".55" stroke-dasharray="2 3"/>';

      var base = Math.min(cwid * 0.24, wall + hd * 0.2), xc = xr + wall;
      walls += '<path d="M' + r(xr) + ',' + r(C[j] - 2) + 'H' + r(xc) + 'V' + r(C[j] + 3) + 'L' + r(xr + base) + ',' + r(B[j]) + 'V' + r(B[j] + 3) +
        'H' + r(xr) + 'Z" fill="url(#' + pre + 'd)"/>';
      if (qo !== null && qo > 0) {
        var w = Math.min(4.5, 1.4 + Math.log(1 + qo) / Math.LN10 * 1.1), dur = Math.max(0.35, 2 - Math.log(1 + qo) / Math.LN10 * 0.6);
        var path = 'M' + r(xc + 1) + ',' + r(C[j] + 4) + 'L' + r(xr + base + 1.5) + ',' + r(B[j] - 3) + (reach(j + 1) ? 'h' + r(cwid * 0.16) : 'l' + r(cwid * 0.1) + ',' + r(cwid * 0.1 * (B[j + 1] - B[j]) / cwid));
        jets += '<path d="' + path + '" fill="none" stroke="#3fa9ff" stroke-opacity=".75" stroke-linejoin="round" stroke-width="' + r(w + 1.2) + '"/>' +
          '<path class="vlt-fl' + (ctx.reduced ? ' vlt-still' : '') + '" d="' + path + '" stroke-dasharray="5 6" stroke-width="' + r(w * 0.55) +
          '" style="animation-duration:' + dur.toFixed(2) + 's"/>';
      }

      var mw = damPower(id, N);
      var ch = change(day, id), chs = '', pct = p === null ? '–' : nf(p * 100, 0) + ' %';
      if (ch) {
        hrs = Math.max(hrs || 0, ch.hrs);
        chs = (ch.cm > 0 ? '▲ ' : ch.cm < 0 ? '▼ ' : '= ') + nf(Math.abs(ch.cm), 0) + ' cm';
      }
      var lab = d[1] + ': ' + (h === null ? L.nod : L.level + ' ' + nf(h, 2) + ' ' + L.asl + ', ' + L.fill + ' ' + pct) +
        (ch ? ', ' + L.ch + ch.hrs + ' h ' + (ch.cm < 0 ? '−' : ch.cm > 0 ? '+' : '') + nf(Math.abs(ch.cm), 0) + ' cm' : '') +
        ', ' + L.inn + ' ' + flow(qi) + ', ' + L.out + ' ' + flow(qo) + ' m³/s';
      hits += '<g class="vlt-dam" role="button" tabindex="0" data-id="' + id + '" aria-label="' + esc(lab) + '"><title>' + esc(lab) + '</title>' +
        '<rect class="vlt-hit" x="' + r(x0 + 1.5) + '" y="' + r(Math.max(1, C[j] - fs - 9)) + '" width="' + r(cwid - 3) + '" height="' +
        r(H - 1 - Math.max(1, C[j] - fs - 9)) + '" rx="6"/></g>';
      function row(n, s, c, f) {
        return s ? '<text class="' + c + '" x="' + r(cx) + '" y="' + r(yTxt + n * lh) + '"' + (f ? ' fill="' + f + '"' : '') + '>' + esc(s) + '</text>' : '';
      }
      txt += '<text class="vlt-tx vlt-b" x="' + r(x0 + cwid * 0.56) + '" y="' + r(C[j] - 5) + '">' + esc(pct) + '</text>' +
        row(0, d[1], 'vlt-tx vlt-b') + row(1, h === null ? '–' : nf(h, 2) + ' m', 'vlt-tx') + row(2, mw === null ? '–' : '≈ ' + nf(mw, mw < 9.95 && mw > 0 ? 1 : 0) + ' MW', 'vlt-tx') + row(3, chs, '') +
        row(4, flow(qi) + ' → ' + flow(qo), '');
    });

    // Praha: řeka a kamenný most s věžemi (schéma)
    var px = 9 * cwid + cwid * 0.2, pr = W, ps = B[8] - tail + 5, pq = num(N && N.praha), u = cwid / 62;
    if (pq === null) pq = num(N && N.dams && N.dams.praha);
    water += '<path d="M' + r(9 * cwid) + ',' + r(ps) + 'H' + r(pr) + 'V' + r(B[8] + 2) + 'H' + r(9 * cwid) + 'Z" fill="url(#' + pre + 'w)"/>' +
      '<path d="M' + r(9 * cwid) + ',' + r(ps) + 'H' + r(pr) + '" stroke="#a9dcff" stroke-width="1.3"/>';
    var bw = pr - px - 2, a = bw / 4, yd = ps - 9 * u, br = 'M' + r(px) + ',' + r(yd) + 'H' + r(px + bw) + 'V' + r(ps + 4);
    for (i = 3; i >= 0; i--) {
      var ax = px + i * a;
      br += 'H' + r(ax + a * 0.86) + 'V' + r(ps) + 'A' + r(a * 0.36) + ',' + r(6 * u) + ' 0 0 0 ' + r(ax + a * 0.14) + ',' + r(ps) + 'V' + r(ps + 4);
    }
    br += 'H' + r(px) + 'Z';
    function tower(x, s) {
      var tw = 6.5 * u * s, th = 13 * u * s;
      return 'M' + r(x) + ',' + r(yd + 1) + 'v' + r(-th) + 'l' + r(tw / 2) + ',' + r(-9 * u * s) + 'l' + r(tw / 2) + ',' + r(9 * u * s) + 'v' + r(th) + 'Z';
    }
    walls += '<path d="' + br + tower(px + 2 * u, 1) + tower(px + bw - 9 * u, 1.1) + '" fill="url(#' + pre + 'd)" fill-opacity=".8"/>';
    var pc = 9.5 * cwid;
    txt += '<text class="vlt-tx vlt-b" x="' + r(pc) + '" y="' + r(yTxt) + '">' + L.prague + '</text>' +
      '<text class="vlt-tx" x="' + r(pc) + '" y="' + r(yTxt + lh) + '">' + esc(pq === null ? '–' : flow(pq) + ' m³/s') + '</text>' +
      '<text x="' + r(pc) + '" y="' + r(yTxt + 2 * lh) + '">Chuchle</text>';

    // legenda ve volném prostoru vpravo nahoře
    var cap = [L.pct, L.io, hrs ? '▲▼ ' + L.ch + hrs + ' h' : ''];
    cap.forEach(function (s, n) {
      if (s) txt += '<text class="vlt-cap" x="' + (W - 4) + '" y="' + r(fs + 3 + n * lh) + '">' + esc(s) + '</text>';
    });

    function grad(id, a1, o1, a2, o2, h) {
      return '<linearGradient id="' + pre + id + '" x1="0" y1="0" x2="' + (h ? 1 : 0) + '" y2="' + (h ? 0 : 1) + '"><stop offset="0" stop-color="' + a1 +
        '" stop-opacity="' + o1 + '"/><stop offset="1" stop-color="' + a2 + '" stop-opacity="' + o2 + '"/></linearGradient>';
    }
    el.innerHTML = '<svg class="vlt-svg" role="group" aria-label="' + esc(L.title) + '" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H +
      '" font-size="' + r(fs) + '"><defs>' + grad('w', '#3fa9ff', 1, '#0e4f8a', 1) + grad('d', '#d3dbdf', 1, '#8f9ca3', 1, 1) +
      grad('g', '#6f8894', .26, '#6f8894', .03) + '</defs>' + ground + water + jets + walls + hits +
      '<g pointer-events="none">' + txt + '</g></svg>';

    // pojistka proti překryvu: příliš široký popisek se zúží na šířku sloupce
    Array.prototype.forEach.call(el.querySelectorAll('text:not(.vlt-cap)'), function (t) {
      var len = t.getComputedTextLength ? t.getComputedTextLength() : 0;
      if (len > cwid - 3) { t.setAttribute('textLength', r(cwid - 3)); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
    });
    if (narrow) el.scrollLeft = scroll;
    if (act) {
      var f = el.querySelector('[data-id="' + act + '"]');
      if (f) f.focus({ preventScroll: true });
    }
  };
})();

// Odhad výkonu elektrárny z odtoku a spádu: P = ρ·g·Q·H·η (parametry děl z modelu simulátoru, core.js). Skutečný výkon veřejný není.
// Pod minimálním průtokem turbín = 0 (voda jde jinudy), shora omezeno hltností a instalovaným výkonem.
// [nádrž pod dílem, dolní voda z0 + a·Q^b, Qmin turbíny, hltnost celkem, výkon celkem MW, účinnost]
const DAM_P = { lipno1: ['lipno2', 559.62, 0, 1, 8, 92, 120, .92], lipno2: [null, 549.6, .15, .6, 2, 20, 1.5, .88], hnevkovice: ['korensko', 349, .06, .65, 6, 60, 9.6, .9], korensko: ['orlik', 345.6, .05, .65, 5, 70, 3.8, .88],
  orlik: ['kamyk', 281.5, .04, .65, 40, 600, 364, .92], kamyk: ['slapy', 265.5, .05, .65, 20, 360, 40, .9], slapy: ['stechovice', 213.5, .05, .65, 30, 300, 144, .92], stechovice: ['vrane', 197.5, .05, .65, 15, 150, 22.5, .9], vrane: [null, 190.2, .035, .75, 15, 180, 13.9, .9] };
function damPower(id, N) {
  const d = N?.dams?.d, c = d?.[id], k = DAM_P[id]; if (!k || c?.h == null || c?.qout == null) return null;
  if (c.qout < k[4] * .8) return 0;
  const tail = Math.max(k[1] + k[2] * Math.pow(c.qout, k[3]), (k[0] && d[k[0]]?.h) || 0), H = Math.max(0, c.h - tail);
  return Math.min(k[6], 9.81 * Math.min(c.qout, k[5]) * H * k[7] / 1000);
}
