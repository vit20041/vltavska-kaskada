/* Velký animovaný podélný profil kaskády. Délky v měřítku, výšky převýšené, obě osy zalomené (stejně jako schema/vltavska-kaskada-profil).
   Geometrie z core.js DAMS_DEF; dno jsou přímky mezi patami hrází (schematicky). Globální funkce renderProfil(el, N, ctx). */
(function () {
  // id, název, ř. km, stálé nadržení, HMP, max. retenční, koruna, dno u hráze, dno pod hrází, index díla nad ním (nebo délka vzdutí)
  const D = [
    ['lipno1', 'Lipno I', 329.5, 716.1, 724.9, 725.6, 728.62, 705.6, 703.5, null, 42],
    ['lipno2', 'Lipno II', 319.1, 557.6, 562.7, 563.35, 564.11, 553.1, 547.6, null, 1.5],
    ['hnevkovice', 'Hněvkovice', 210.4, 364.6, 370.1, 370.1, 372.6, 352, 347, null, 16],
    ['korensko', 'Kořensko', 200.4, 347.8, 352.6, 353.6, 354.5, 343.5, 343.6, 2],
    ['orlik', 'Orlík', 144.65, 329.6, 349.9, 353.6, 354.6, 284, 279.5, 3],
    ['kamyk', 'Kamýk', 134.7, 282.1, 284.6, 284.6, 287.1, 266, 263.5, 4],
    ['slapy', 'Slapy', 91.5, 246.6, 270.6, 270.6, 279.2, 213, 211.5, 5],
    ['stechovice', 'Štěchovice', 84.4, 215.8, 219.4, 219.4, 220.8, 200, 195.5, 6],
    ['vrane', 'Vrané', 71.3, 199.1, 200.1, 200.1, 203.6, 185, 188.2, 7]
  ].map(a => ({ id: a[0], n: a[1], km: a[2], st: a[3], z: a[4], r: a[5], cr: a[6], b0: a[7], bd: a[8], up: a[9], L: a[10] }));
  D.forEach(d => { if (d.up != null) { d.k1 = D[d.up].km - .1; d.b1 = D[d.up].bd; } else { d.k1 = d.km + d.L * (d.r - d.b0) / (d.z - d.b0); d.b1 = d.r; } });
  const PLC = [[345, 'Frymburk'], [316, 'Vyšší Brod'], [226, 'České Budějovice', 1], [201.5, 'Týn n. Vlt. (Lužnice)'], [169, 'Zvíkov (Otava)'], [78.5, 'Davle (Sázava)'], [62.5, 'Zbraslav'], [56.6, 'Praha']];
  const BY = [[735, 695], [570, 540], [380, 172]], BX = [[378, 316], [232, 56]];
  const CSS = `.pf{position:relative;flex:1;min-height:0;overflow:auto hidden}.pf svg,.pf canvas{position:absolute;left:0;top:0}.pf canvas{pointer-events:none}
.pf text{fill:var(--mu);font-size:var(--f)}.pf .w{fill:var(--tx)}.pf .b{font-weight:600}.pf .d{cursor:pointer;outline:none}.pf .cd{fill:#10212a;stroke:#1d323c;transition:fill .15s,stroke .15s}.pf .ld{stroke:#4a626d;transition:stroke .15s}
.pf .d:hover .cd,.pf .d:focus-visible .cd{fill:#17303c;stroke:#6cc4ff}.pf .d:hover .ld,.pf .d:focus-visible .ld{stroke:#6cc4ff}.pf .d:hover .wl,.pf .d:focus-visible .wl{fill:#dff2ff}`;
  const num = v => typeof v === 'number' && isFinite(v) ? v : null, f1 = v => v.toFixed(1);
  function seg(v, bs, s, gap, p) { let q = null; for (const b of bs) { if (q != null) { if (v >= b[0]) return p + (q - v) / (q - b[0]) * gap; p += gap; } if (v >= b[1]) return p + (b[0] - v) * s; p += (b[0] - b[1]) * s; q = b[1]; } return p + (q - v) * s; }

  window.renderProfil = function (el, N, ctx) {
    const { lang, nf } = ctx, L = (c, e) => lang === 'cs' ? c : e, dd = N?.dams?.d || {}, sx = el.scrollLeft;
    const W = Math.max(1080, el.clientWidth), H = Math.max(430, el.clientHeight - (el.clientWidth < 1080 ? 12 : 0)), fs = Math.max(11.5, Math.min(21, W / 128, H / 52)), lh = fs * 1.34;
    const x0 = fs * 3.6, x1 = W - 4, ch = lh * 7.3 + fs * .6, y0 = ch + lh * 2.1, y1 = H - lh * 1.5, G = fs, GX = fs * 2.6;
    const sum = b => b.reduce((a, c) => a + c[0] - c[1], 0), kx = (x1 - x0 - GX) / sum(BX), ky = (y1 - y0 - 2 * G) / sum(BY);
    const X = k => seg(k, BX, kx, GX, x0), Y = h => seg(h, BY, ky, G, y0), pt = (k, h) => f1(X(k)) + ',' + f1(Y(h));
    const kb = (d, h) => h >= d.b1 ? d.k1 : d.km + (h - d.b0) / (d.b1 - d.b0) * (d.k1 - d.km);
    const poly = (d, lo, hi) => { const p = [[d.km, hi], [kb(d, hi), hi]]; if (hi > d.b1) p.push([d.k1, Math.max(lo, d.b1)]); if (lo < d.b1) p.push([kb(d, lo), lo]); p.push([d.km, lo]); return p; };
    const pg = (p, a) => `<polygon points="${p.map(q => pt(...q)).join(' ')}" ${a}/>`;
    const bed = [[378, 727.9], [329.5, 705.6], [329.3, 703.5], [D[1].k1, 563.35], [319.1, 553.1], [318.9, 547.6], [226.4, 370.1], [210.4, 352], [210.3, 347], [200.4, 343.5], [200.3, 343.6], [144.65, 284], [144.55, 279.5], [134.7, 266], [134.6, 263.5], [91.5, 213], [91.4, 211.5], [84.4, 200], [84.3, 195.5], [71.3, 185], [71.2, 188.2], [56, 185.2]];
    let s = `<defs><linearGradient id="pfg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4138"/><stop offset="1" stop-color="#171d1c"/></linearGradient></defs>`;
    for (const h of [725, 700, 550, 350, 300, 250, 200]) s += `<path d="M${f1(x0)},${f1(Y(h))}H${f1(x1)}" stroke="#16272f"/><text x="${f1(x0 - 8)}" y="${f1(Y(h) + fs * .35)}" text-anchor="end">${h}</text>`;
    s += `<text x="0" y="${f1(y0 - fs * .6)}">${L('m n. m.', 'm a.s.l.')}</text>`;
    for (const q of [0, 1]) { const m = (Y(BY[q][1]) + Y(BY[q + 1][0])) / 2; s += `<path d="M${f1(x0 - fs)},${f1(m - 5)}l${f1(fs)},3.4l${f1(-fs)},3.4l${f1(fs)},3.4" stroke="#8ba0aa" stroke-width="1.5" fill="none"/>`; }
    s += `<polygon points="${bed.map(q => pt(...q)).join(' ')} ${f1(x1)},${f1(y1)} ${f1(x0)},${f1(y1)}" fill="url(#pfg)"/><polyline points="${bed.map(q => pt(...q)).join(' ')}" fill="none" stroke="#7d8570" stroke-width="1.3"/>`;
    // osa kilometrů, zalomení, obce
    for (const k of [375, 350, 325, 225, 200, 175, 150, 125, 100, 75]) s += `<path d="M${f1(X(k))},${f1(y1)}v5" stroke="#4a626d"/><text x="${f1(X(k))}" y="${f1(y1 + lh)}" text-anchor="middle">${k}</text>`;
    const bm = (X(316) + X(232)) / 2; s += `<path d="M${f1(x0)},${f1(y1)}H${f1(x1)}" stroke="#4a626d"/><path d="M${f1(bm - 7)},${f1(y1 + 6)}l5,-12l5,12l5,-12" stroke="#8ba0aa" stroke-width="1.5" fill="none"/><text x="0" y="${f1(y1 + lh)}">${L('ř. km', 'river km')}</text>`;
    let plc = ''; for (const [k, n, g] of PLC) { const lo = k < 90, yy = lo ? Math.min(Y(k > 71.3 ? Math.max(D[8].z, num(dd.vrane?.h) ?? 0) : 189.5) - 8) : y1 - 12, x = g ? bm + fs * .9 : X(k); plc += `${lo ? `<path d="M${f1(x)},${f1(y1 - 8)}V${f1(yy + 4)}" stroke="#a9b89a" stroke-opacity=".6" stroke-dasharray="1.5 3"/>` : ''}<circle cx="${f1(x)}" cy="${f1(y1 - 5)}" r="2.2" fill="#a9b89a"/><text transform="translate(${f1(x + fs * .33)} ${f1(yy)}) rotate(-90)" style="fill:#a9b89a;font-size:${f1(fs * .88)}px">${n}</text>`; }

    // nádrže, řeka, hráze, kartičky
    const res = [], riv = [], jets = [], cw = W / 9; let cards = '', tot = 0, any = false;
    const day = Array.isArray(N?.damDay) ? N.damDay : [];
    D.forEach((d, i) => {
      const c = dd[d.id] || {}, h = num(c.h), qi = num(c.qin), qo = num(c.qout), mw = damPower(d.id, N), inst = DAM_P[d.id][6];
      const hh = h == null ? null : Math.max(d.b0 + .5, Math.min(d.r, h)); if (mw != null) { tot += mw; any = true; }
      if (d.r > d.z) s += pg(poly(d, Math.max(d.z, hh ?? 0), d.r), 'fill="#ffb224" fill-opacity=".1" stroke="#ffb224" stroke-opacity=".55" stroke-dasharray="3 3"');
      if (hh == null) s += pg(poly(d, d.b0, d.z), 'fill="#8ba0aa" fill-opacity=".12" stroke="#8ba0aa" stroke-dasharray="4 4"');
      else {
        if (hh < d.z) s += pg(poly(d, hh, d.z), 'fill="#59b8ff" fill-opacity=".09" stroke="#59b8ff" stroke-opacity=".6" stroke-dasharray="4 4"');
        s += pg(poly(d, d.b0, Math.min(hh, d.st)), 'fill="#174a78"'); if (hh > d.st) s += pg(poly(d, d.st, hh), 'fill="#2b86dc"');
        res.push({ p: poly(d, d.b0, hh).map(q => [X(q[0]), Y(q[1])]), a: X(kb(d, hh)), b: X(d.km), y: Y(hh), yb: Y(d.b0), q: qo ?? 0, qi: qi ?? 0 });
      }
      const ke = hh == null ? d.k1 : kb(d, hh), be = d.b1 === d.r && d.up == null ? Math.min(d.r, hh ?? d.r) : Math.min(d.b1, hh ?? d.b1);
      const from = i === 0 ? [378, 727.9] : i < 3 ? [D[i - 1].km - .2, D[i - 1].bd] : [d.k1, d.b1], q = i ? num(dd[D[i - 1].id]?.qout) : qi;
      if (from[0] - ke > .3) riv.push({ p: [from, ...(i < 3 ? [[d.k1, d.r]] : []), [ke, be]].map(v => [X(v[0]), Y(v[1]) - 1.5]), q: q ?? 0 });
      const xc = X(d.km), w = Math.max(5, W / 190) * (d.cr - d.b0 > 40 ? 1.5 : 1), yt = Y(d.cr), yb = Y(Math.min(d.b0, d.bd) - 1);
      const nx = D[i + 1], th = nx && nx.up === i ? num(dd[nx.id]?.h) : null, ty = Math.min(Y(d.bd) - 2, th == null ? 1e9 : Y(Math.min(th, nx.r)));
      jets.push({ x: xc + w * .5, y: Y(d.b0 + (d.cr - d.b0) * .22), ty, q: qo ?? 0, mw: mw ?? 0, f: mw ? Math.min(1, mw / inst) : 0, r: Math.max(5, fs * .55), cy: yb + fs * 1.05, cx: xc });
      const wall = `<polygon class="wl" points="${f1(xc - w * .25)},${f1(yt)} ${f1(xc + w * .15)},${f1(yt)} ${f1(xc + w * .5)},${f1(yb)} ${f1(xc - w * .5)},${f1(yb)}" fill="#b9c4cb" stroke="#0b171d"/>`;
      // kartička
      const x = i * cw + 3, cx = x + 8, rx = x + cw - 14, Lh = k => lh * k + fs * .25, pc = hh == null ? null : (h - d.st) / (d.z - d.st) * 100;
      const pts = day.map(r => [r[0], num(r[1]?.[d.id]?.[0])]).filter(r => r[1] != null); let sp = '', chg = '';
      if (pts.length > 3 && pts.at(-1)[0] - pts[0][0] >= 720) {
        const a = Math.min(...pts.map(p => p[1])), b = Math.max(...pts.map(p => p[1])), R = Math.max(.1, b - a), t0 = pts[0][0], tw = pts.at(-1)[0] - t0, sw = cw * .36, sy = Lh(5.15);
        sp = `<polyline points="${pts.map(p => f1(rx - sw + (p[0] - t0) / tw * sw) + ',' + f1(sy - ((p[1] - (a + b) / 2) / R + .5) * lh * .8)).join(' ')}" fill="none" stroke="#59b8ff" stroke-width="1.6"/>`;
        const cm = Math.round((pts.at(-1)[1] - pts[0][1]) * 100); chg = `${cm > 0 ? '▲' : cm < 0 ? '▼' : '='} ${Math.abs(cm)} cm / ${Math.round(tw / 60)} h`;
      }
      const tx = (k, v, cl = '', an = '') => `<text x="${f1(an ? rx : cx)}" y="${f1(Lh(k))}" class="${cl}" ${an ? 'text-anchor="end"' : ''}>${v}</text>`, bw = rx - cx;
      const lab = `${d.n}: ${L('hladina', 'level')} ${nf(h, 2)} m, ${L('odtok', 'outflow')} ${nf(qo, 1)} m³/s, ${L('výkon odhad', 'estimated output')} ${nf(mw, 1)} MW`;
      cards += `<g class="d" tabindex="0" role="button" data-dam="${d.id}" aria-label="${lab}"><path class="ld" d="M${f1(x + cw / 2 - 3)},${f1(ch)}L${f1(xc)},${f1(yt - 3)}" fill="none"/>${wall}<circle cx="${f1(xc)}" cy="${f1(yt - 3)}" r="3" fill="#dfe8ec"/>
<rect class="cd" x="${f1(x)}" y="1" width="${f1(cw - 6)}" height="${f1(ch - 1)}" rx="7"/><text x="${f1(cx)}" y="${f1(Lh(1))}" class="w b" style="font-size:${f1(fs * 1.15)}px">${d.n}</text>${tx(1, pc == null ? '–' : nf(pc) + ' %', 'w', 1)}
<rect x="${f1(cx)}" y="${f1(Lh(1.32))}" width="${f1(bw)}" height="4" rx="2" fill="#1d323c"/><rect x="${f1(cx)}" y="${f1(Lh(1.32))}" width="${f1(bw * Math.max(0, Math.min(1, (pc || 0) / 100)))}" height="4" rx="2" fill="#2b86dc"/>
<text x="${f1(cx)}" y="${f1(Lh(2.7))}" class="w b" style="font-size:${f1(fs * 1.25)}px">${nf(h, 2)} m</text>${tx(3.8, c.V == null ? '' : nf(c.V, c.V < 10 ? 2 : 1) + L(' mil. m³', ' M m³'))}${tx(4.85, chg ? chg.split(' / ')[0] : '')}${sp}
${tx(5.95, `${nf(qi, 1)} → ${nf(qo, 1)} m³/s`, 'w')}<text x="${f1(cx)}" y="${f1(Lh(7))}" class="b" style="fill:#4be08a">${mw == null ? '–' : '≈ ' + nf(mw, mw && mw < 9.95 ? 1 : 0)}<tspan style="fill:var(--mu);font-weight:400"> / ${nf(inst, inst % 1 ? 1 : 0)} MW</tspan></text></g>`;
    });
    riv.push({ p: [[71.2, 188.2], [56, 185.2]].map(v => [X(v[0]), Y(v[1]) - 1.5]), q: num(dd.vrane?.qout) ?? 0 });
    s += riv.map(r => `<polyline points="${r.p.map(p => p.map(f1).join(',')).join(' ')}" fill="none" stroke="#2b86dc" stroke-width="2.6"/>`).join('') + plc + cards;
    // legenda ve volném místě v terénu, kudy nevedou spojnice
    const lx = X(371), ly = Y(312), leg = [['#174a78', '', L('stálé nadržení', 'dead storage')], ['#2b86dc', '', L('zásobní prostor, naplněná část', 'operating storage, filled')], ['#59b8ff22', '#59b8ff', L('volné místo do horní hladiny', 'free space up to the top level')], ['#ffb22422', '#ffb224', L('retence pro povodně', 'flood retention')]];
    const ky0 = ky * 1000, sc = f1(ky0 / kx / 1); s += leg.map((g, i) => `<rect x="${f1(lx)}" y="${f1(ly + i * lh - fs * .8)}" width="${f1(fs * 1.6)}" height="${f1(fs * .9)}" rx="2" fill="${g[0]}" ${g[1] ? `stroke="${g[1]}" stroke-dasharray="3 3"` : ''}/><text x="${f1(lx + fs * 2.1)}" y="${f1(ly + i * lh)}" class="w">${g[2]}</text>`).join('')
      + `<path d="M${f1(lx)},${f1(ly + 4.4 * lh - fs * .35)}h${f1(25 * kx)}" stroke="#eef4f6" stroke-width="2"/><text x="${f1(lx + 25 * kx + 8)}" y="${f1(ly + 4.4 * lh)}">25 km, ${L('výšky převýšené', 'heights exaggerated')} ${nf(Math.round(sc / 10) * 10)}×</text>`;
    el.innerHTML = `<style>${CSS}</style><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="--f:${f1(fs)}px">${s}</svg><canvas style="width:${W}px;height:${H}px"></canvas>`; el.classList.add('pf'); el.scrollLeft = sx;
    const hit = e => e.target.closest('.d')?.dataset.dam; el.onclick = e => { const k = hit(e); if (k) { e.stopPropagation(); ctx.open(k); } }; el.onkeydown = e => { const k = (e.key === 'Enter' || e.key === ' ') && hit(e); if (k) { e.preventDefault(); e.stopPropagation(); ctx.open(k); } };

    // animace: pohyb vody, vlnky, odtok pod hrází, točící se turbíny (jen u děl s odhadovaným výkonem)
    const cv = el.querySelector('canvas'), dp = Math.min(2, devicePixelRatio || 1); cv.width = W * dp; cv.height = H * dp; const g = cv.getContext('2d'), sp = q => q > .05 ? 9 + 5 * Math.sqrt(q) : 0;
    const len = r => { r.l = [0]; for (let i = 1; i < r.p.length; i++) r.l.push(r.l[i - 1] + Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1])); return r; }; riv.forEach(len);
    const fr = (n, k) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    function draw(ms) {
      const T = ms / 1000; g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round';
      res.forEach((r, j) => {
        g.save(); g.beginPath(); r.p.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.clip();
        const w = r.b - r.a, n = Math.round(Math.max(5, Math.min(60, w * (r.yb - r.y) / 900))), v = sp((r.q + r.qi) / 2) * .8; g.lineWidth = 1.3;
        for (let i = 0; i < n; i++) { const u = (fr(i, j) + T * v * (.6 + .8 * fr(i, j + 9)) / w) % 1, x = r.a + u * w, y = r.y + 4 + fr(i, j + 20) * (r.yb - r.y - 4) * u; g.globalAlpha = .5 * Math.sin(Math.PI * u); g.strokeStyle = '#d6efff'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5 - v * .25, y); g.stroke(); }
        g.restore(); g.globalAlpha = .95; g.strokeStyle = '#b6e2ff'; g.lineWidth = 1.6; g.beginPath(); for (let x = r.a; x <= r.b; x += 4) { const y = r.y + .9 * Math.sin(x * .09 - T * 2.1) * Math.sin(x * .031 + T); x === r.a ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
        const gx = r.a + ((T * 55 + j * 130) % (w + 160)) - 80, gl = g.createLinearGradient(gx - 70, 0, gx + 70, 0); gl.addColorStop(0, '#fff0'); gl.addColorStop(.5, '#ffffffd0'); gl.addColorStop(1, '#fff0'); g.strokeStyle = gl; g.beginPath(); g.moveTo(Math.max(r.a, gx - 70), r.y); g.lineTo(Math.max(r.a, Math.min(r.b, gx + 70)), r.y); g.stroke();
      });
      g.strokeStyle = '#e6f6ff'; g.globalAlpha = .9; g.lineWidth = 1.6;
      riv.forEach(r => { const v = sp(r.q); if (!v) return; const tl = r.l.at(-1); for (let d = (T * v * 1.5) % 22; d < tl; d += 22) { let i = 1; while (r.l[i] < d) i++; const k = (d - r.l[i - 1]) / (r.l[i] - r.l[i - 1] || 1), a = r.p[i - 1], b = r.p[i], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, x = a[0] + dx * k, y = a[1] + dy * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx / m * 6, y + dy / m * 6); g.stroke(); } });
      jets.forEach((q, j) => {
        if (q.q > .05) { const n = Math.round(5 + Math.min(30, Math.sqrt(q.q) * 2.2)), R = 5 + Math.min(16, Math.sqrt(q.q)); g.fillStyle = '#f2fbff'; for (let i = 0; i < n; i++) { const u = (fr(i, j) + T * (.7 + fr(i, 3) * .5)) % 1; g.globalAlpha = .9 * (1 - u); g.beginPath(); g.arc(q.x + u * R * 1.5, q.ty - Math.sin(u * 3.14) * R * .45 * fr(i, 5), .8 + 1.1 * fr(i, 7), 0, 7); g.fill(); } }
        if (q.mw > 0) { const a = T * (2.2 + 3 * q.f); g.globalAlpha = 1; g.fillStyle = '#0b171d'; g.strokeStyle = '#4be08a'; g.lineWidth = 1.5; g.beginPath(); g.arc(q.cx, q.cy, q.r, 0, 7); g.fill(); g.stroke(); for (let b = 0; b < 3; b++) { const z = a + b * 2.094; g.beginPath(); g.moveTo(q.cx, q.cy); g.quadraticCurveTo(q.cx + Math.cos(z + .5) * q.r * .5, q.cy + Math.sin(z + .5) * q.r * .5, q.cx + Math.cos(z) * q.r * .78, q.cy + Math.sin(z) * q.r * .78); g.stroke(); } }
      });
      g.globalAlpha = 1;
    }
    draw(performance.now()); if (!ctx.reduced) (function loop(ms) { if (!cv.isConnected) return; draw(ms); requestAnimationFrame(loop); })(performance.now());
    return { mw: any ? tot : null, inst: D.reduce((a, d) => a + DAM_P[d.id][6], 0), V: D.every(d => num(dd[d.id]?.V) != null) ? D.reduce((a, d) => a + dd[d.id].V, 0) : null };
  };
})();
