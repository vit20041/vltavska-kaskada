/* Otázky a odpovědi, denní rekordy a veličiny pro upozornění. Čisté funkce bez DOM; časy v minutách epochy. */
var askNow = function () { return Math.floor(Date.now() / 60000); };
var askNum = function (x) { return typeof x === 'number' && isFinite(x); };
var askArr = function (x) { return Array.isArray(x) ? x : []; };
var askDtf = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
/* Složky pražského času. */
function askParts(t) {
  var o = {}; askDtf.formatToParts(new Date(t * 60000)).forEach(function (p) { o[p.type] = +p.value; });
  return { y: o.year, m: o.month, d: o.day, H: o.hour, M: o.minute };
}
/* Posun pražského času od UTC v minutách. */
function askOff(t) { t = Math.floor(t); var p = askParts(t); return Date.UTC(p.y, p.m - 1, p.d, p.H, p.M) / 60000 - t; }
/* Pražská půlnoc dne, do kterého spadá t; add = posun o celé dny (správně i přes změnu času). */
function askMidnight(t, add) {
  var p = askParts(t), loc = Date.UTC(p.y, p.m - 1, p.d + (add || 0)) / 60000;
  var g = loc - askOff(loc - 60); return loc - askOff(g);
}
function askDate(t) { var p = askParts(t); return p.d + '. ' + p.m + '.'; }
function askDateEn(t) { var p = askParts(t); return p.d + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][p.m - 1]; }
/* Čas; není-li z dnešního dne, doplní datum. */
function askT(t, f) {
  var h = f.time(t), same = askMidnight(t) === askMidnight(askNow());
  return { cs: same ? h : askDate(t) + ' ' + h, en: same ? h : askDateEn(t) + ' ' + h };
}
/* „v 9:15“, ale „ve 12:15“, „ve 20:00“. */
function askV(t, f) {
  var h = f.time(t), H = askParts(t).H;
  if (askMidnight(t) !== askMidnight(askNow())) return 'dne ' + askDate(t) + ' ' + h;
  return ([2, 3, 4, 12, 13, 14, 20, 22, 23].indexOf(H) >= 0 ? 've ' : 'v ') + h;
}
function askU(n, dec, unit, f) { return f.nf(n, dec) + '\u00a0' + unit; }
function askMW(n, f) { return askU(Math.round(n), 0, 'MW', f); }
/* Poslední platná hodnota minutové řady {v,t}. */
function askLast(N, arr) {
  arr = askArr(arr); if (!N || !askNum(N.t0)) return null;
  for (var i = arr.length - 1; i >= 0; i--) if (askNum(arr[i])) return { v: arr[i], t: N.t0 + i, age: arr.length - 1 - i };
  return null;
}
/* Extrém minutové řady od času from. */
function askExt(N, arr, from, sign) {
  var b = null; arr = askArr(arr); if (!N || !askNum(N.t0)) return null;
  for (var i = Math.max(0, from - N.t0); i < arr.length; i++) if (askNum(arr[i]) && (!b || sign * arr[i] > sign * b.v)) b = { v: arr[i], t: N.t0 + i };
  return b;
}
function askFlow(N, k) { var o = N && N.flows && N.flows[k]; return o ? askLast(N, o.a) : null; }
function askSum(N) {
  var s = askFlow(N, 'SUM'); if (s) return s;
  var v = 0, t = Infinity, age = 0;
  for (var k of ['PSE', 'SEPS', 'APG', 'TENNET', 'HZ50']) { var x = askFlow(N, k); if (!x) return null; v += x.v; t = Math.min(t, x.t); age = Math.max(age, x.age); }
  return { v: v, t: t, age: age };
}
/* Poslední úplná čtvrthodina výroby: {t, s:{...}, sum}. */
function askGen(N) {
  var g = N && N.gen, T = askArr(g && g.t), S = g && g.s; if (!S) return null;
  for (var i = T.length - 1; i >= 0; i--) {
    if (!askNum(T[i]) || !['nuclear', 'coal'].every(function (k) { return askNum(askArr(S[k])[i]); })) continue;
    var o = {}, sum = 0;
    for (var k in S) { var v = askArr(S[k])[i]; if (askNum(v)) { o[k] = v; if (v > 0) sum += v; } }
    if (sum > 0) return { t: T[i], s: o, sum: sum };
  }
  return null;
}
function askGenLast(N, k) {
  var g = N && N.gen, T = askArr(g && g.t), a = askArr(g && g.s && g.s[k]);
  for (var i = T.length - 1; i >= 0; i--) if (askNum(a[i]) && askNum(T[i])) return { v: a[i], t: T[i] };
  return null;
}
function askGenMax(N, k, from) {
  var g = N && N.gen, T = askArr(g && g.t), a = askArr(g && g.s && g.s[k]), b = null;
  T.forEach(function (t, i) { if (t >= from && askNum(a[i]) && (!b || a[i] > b.v)) b = { v: a[i], t: t }; });
  return b;
}
/* Čtvrthodinové ceny dne (0 = dnes, 1 = zítra): [{t,v}]. */
function askDay(N, add) {
  var m = askMidnight(askNow(), add), e = askMidnight(askNow(), add + 1), r = [];
  askArr(N && N.price).forEach(function (p) {
    if (p && p.t0 >= m && p.t0 < e) askArr(p.v).forEach(function (v, i) { if (askNum(v)) r.push({ t: p.t0 + i * 15, v: v }); });
  });
  return r;
}
function askPriceNow(N) {
  var n = askNow(), r = null; askDay(N, 0).forEach(function (q) { if (n >= q.t && n < q.t + 15) r = q; }); return r;
}
/* Nejlevnější (sign −1) nebo nejdražší (+1) souvislá hodina ze čtyř čtvrthodin začínající nejdříve v from. */
function askHour(q, from, sign) {
  var b = null;
  for (var i = 0; i + 3 < q.length; i++) {
    if (q[i].t < from || q[i + 3].t - q[i].t !== 45) continue;
    var v = (q[i].v + q[i + 1].v + q[i + 2].v + q[i + 3].v) / 4;
    if (!b || sign * v > sign * b.v) b = { t: q[i].t, v: v };
  }
  return b;
}
function askPrice(N, v, f) {
  var s = askU(v, 1, 'EUR/MWh', f), fx = N && N.fx && N.fx.eur, k = askNum(fx) ? f.nf(v * fx / 1000, 2) : null;
  return { cs: s + (k ? ' (' + k + '\u00a0Kč/kWh)' : ''), en: s + (k ? ' (CZK\u00a0' + k + '/kWh)' : '') };
}
function askRange(t, f) { return f.time(t) + '–' + f.time(t + 60); }
function askExtremeHour(N, f, sign) {
  var a = askHour(askDay(N, 0), askNow(), sign), b = askHour(askDay(N, 1), 0, sign); if (!a && !b) return null;
  var w = sign < 0 ? ['nejlevnější', 'cheapest'] : ['nejdražší', 'most expensive'], cs = [], en = [], p;
  if (a) {
    p = askPrice(N, a.v, f);
    cs.push('Ve zbytku dneška bude elektřina na burze ' + w[0] + ' od ' + f.time(a.t) + ' do ' + f.time(a.t + 60) + ', v průměru ' + p.cs + '.');
    en.push('For the rest of today, the ' + w[1] + ' hour on the day-ahead market is ' + f.time(a.t) + ' to ' + f.time(a.t + 60) + ', averaging ' + p.en + '.');
  } else { cs.push('Dnes už celá hodina nezbývá.'); en.push('There is no full hour left today.'); }
  if (b) {
    p = askPrice(N, b.v, f);
    cs.push('Zítra (' + askDate(b.t) + ') to bude od ' + f.time(b.t) + ' do ' + f.time(b.t + 60) + ', v průměru ' + p.cs + '.');
    en.push('Tomorrow (' + askDateEn(b.t) + ') it is ' + f.time(b.t) + ' to ' + f.time(b.t + 60) + ', averaging ' + p.en + '.');
  } else { cs.push('Ceny na zítřek zatím nejsou k dispozici.'); en.push('Prices for tomorrow are not available yet.'); }
  var best = !a ? b : !b ? a : (sign * b.v > sign * a.v ? b : a), tm = best === b;
  return { cs: cs.join(' '), en: en.join(' '), hl: { cs: (tm ? 'zítra ' : 'dnes ') + askRange(best.t, f), en: (tm ? 'tomorrow ' : 'today ') + askRange(best.t, f) } };
}
function askJoin(a, w) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ' + w + ' ' + a[a.length - 1]; }
/* Čas z libovolného zápisu (minuty, ms, text) na minuty epochy. */
function askTime(x) {
  if (typeof x === 'string') x = Date.parse(x);
  return !askNum(x) ? null : x > 1e10 ? x / 60000 : x;
}
function askDam(N, id) { var D = N && N.dams, d = D && D.d && D.d[id]; return d ? { t: D.t, h: d.h, V: d.V, qin: d.qin, qout: d.qout } : null; }
var ASK_SRC = [['nuclear', 'jádro', 'nuclear'], ['coal', 'uhlí', 'coal'], ['gas', 'plyn', 'gas'], ['solar', 'slunce', 'solar'], ['wind', 'vítr', 'wind'], ['hydro', 'voda', 'hydro'], ['pumped', 'přečerpávací elektrárny', 'pumped storage'], ['other', 'ostatní zdroje', 'other sources'], ['industrial', 'závodní elektrárny', 'industrial plants']];
var ASK_CITY = { praha: ['v Praze', 'Prague'], plzen: ['v Plzni', 'Plzeň'], cb: ['v Českých Budějovicích', 'České Budějovice'], hk: ['v Hradci Králové', 'Hradec Králové'], brno: ['v Brně', 'Brno'], ostrava: ['v Ostravě', 'Ostrava'] };

/* Slunce / vítr: okamžitá výroba a dnešní maximum. */
function askRenew(N, f, k, cs, en) {
  var g = askGenLast(N, k); if (!g) return null;
  var a = askGen(N), T = askT(g.t, f), pk = askGenMax(N, k, askMidnight(askNow()));
  var sh = a && a.t === g.t ? 100 * g.v / a.sum : null, hl = askMW(g.v, f);
  var c = Math.round(g.v) <= 0 ? cs + ' teď nedodávají do sítě nic (čtvrthodina od ' + T.cs + ').' : cs + ' dodávají ' + hl + (sh !== null ? ', což je ' + askU(sh, 1, '%', f) + ' české výroby' : '') + ' (čtvrthodina od ' + T.cs + ').';
  var e = Math.round(g.v) <= 0 ? en + ' are supplying nothing right now (quarter-hour from ' + T.en + ').' : en + ' are supplying ' + hl + (sh !== null ? ', or ' + f.nf(sh, 1) + '% of Czech generation' : '') + ' (quarter-hour from ' + T.en + ').';
  if (pk && pk.v >= 0.5) { c += ' Dnešní maximum zatím bylo ' + askMW(pk.v, f) + ' ' + askV(pk.t, f) + '.'; e += ' Today’s peak so far was ' + askMW(pk.v, f) + ' at ' + f.time(pk.t) + '.'; }
  return { cs: c, en: e, hl: hl };
}

var QUESTIONS = [
  { id: 'cheapest', q: { cs: 'Kdy bude elektřina nejlevnější?', en: 'When will electricity be cheapest?' }, a: function (N, H, f) { return askExtremeHour(N, f, -1); } },
  { id: 'dearest', q: { cs: 'Kdy bude elektřina nejdražší?', en: 'When will electricity be most expensive?' }, a: function (N, H, f) { return askExtremeHour(N, f, 1); } },
  { id: 'washing', q: { cs: 'Je teď dobrá chvíle zapnout pračku?', en: 'Is now a good time to run the washing machine?' }, a: function (N, H, f) {
    var q = askDay(N, 0), c = askPriceNow(N); if (!c || q.length < 8) return null;
    var less = q.filter(function (x) { return x.v < c.v; }).length, r = less / q.length, p = askPrice(N, c.v, f), L = f.nf(Math.round(100 * r), 0), M = f.nf(Math.round(100 * q.filter(function (x) { return x.v > c.v; }).length / q.length), 0);
    var w = r < 1 / 3 ? [['ano', 'yes'], 'Ano, cena patří k nejnižším za dnešek', 'Yes, the price is among the lowest today'] : r < 2 / 3 ? [['průměr', 'average'], 'Ujde to, cena je v rámci dneška průměrná', 'It is fine, the price is about average for today'] : [['raději počkat', 'better wait'], 'Spíš ne, cena patří k nejvyšším za dnešek', 'Not really, the price is among the highest today'];
    var cs = w[1] + ': ve čtvrthodině od ' + f.time(c.t) + ' je to ' + p.cs + '; levnějších je ' + L + '\u00a0% a dražších ' + M + '\u00a0% dnešních čtvrthodin.';
    var en = w[2] + ': ' + p.en + ' in the quarter-hour from ' + f.time(c.t) + '; ' + L + '% of today’s quarter-hours are cheaper and ' + M + '% dearer.';
    var b = askHour(q, askNow(), -1);
    if (b && b.v < c.v - 1) { cs += ' Dnes ještě zlevní, nejvíc mezi ' + f.time(b.t) + ' a ' + f.time(b.t + 60) + '.'; en += ' It gets cheaper later today, lowest between ' + f.time(b.t) + ' and ' + f.time(b.t + 60) + '.'; }
    return { cs: cs + ' Jde o burzovní cenu bez distribuce a daní, takže na ní záleží jen se spotovým tarifem.', en: en + ' This is the spot price without distribution and taxes, so it only matters if you have a spot tariff.', hl: { cs: w[0][0], en: w[0][1] } };
  } },
  { id: 'flows', q: { cs: 'Odkud teď elektřinu dovážíme a kam ji vyvážíme?', en: 'Where are we importing from and exporting to right now?' }, a: function (N, H, f) {
    var s = askSum(N); if (!s) return null;
    var P = { PSE: askFlow(N, 'PSE'), SEPS: askFlow(N, 'SEPS'), APG: askFlow(N, 'APG') }, a = askFlow(N, 'TENNET'), b = askFlow(N, 'HZ50');
    var L = [[P.PSE, 'z Polska', 'do Polska', 'Poland'], [P.SEPS, 'ze Slovenska', 'na Slovensko', 'Slovakia'], [P.APG, 'z Rakouska', 'do Rakouska', 'Austria'], [a && b ? { v: a.v + b.v } : null, 'z Německa', 'do Německa', 'Germany']].filter(function (x) { return x[0] && Math.abs(x[0].v) >= 0.5; });
    L.sort(function (x, y) { return Math.abs(y[0].v) - Math.abs(x[0].v); });
    var im = L.filter(function (x) { return x[0].v > 0; }), ex = L.filter(function (x) { return x[0].v < 0; }), m = function (x) { return askMW(Math.abs(x[0].v), f); };
    var T = askT(s.t, f), z = Math.round(s.v), hl = askMW(Math.abs(z), f);
    var cs = z === 0 ? 'Celková bilance je teď vyrovnaná' : 'Česko teď celkově ' + (z > 0 ? 'dováží ' : 'vyváží ') + hl, en = z === 0 ? 'Czechia’s net balance is zero' : 'On balance, Czechia is ' + (z > 0 ? 'importing ' : 'exporting ') + hl;
    cs += ' (' + T.cs + ').'; en += ' (' + T.en + ').';
    if (im.length) { cs += ' Elektřina k nám teče ' + askJoin(im.map(function (x) { return x[1] + ' (' + m(x) + ')'; }), 'a') + '.'; en += ' Power flows in from ' + askJoin(im.map(function (x) { return x[3] + ' (' + m(x) + ')'; }), 'and') + '.'; }
    if (ex.length) { cs += ' Od nás odtéká ' + askJoin(ex.map(function (x) { return x[2] + ' (' + m(x) + ')'; }), 'a') + '.'; en += ' It flows out to ' + askJoin(ex.map(function (x) { return x[3] + ' (' + m(x) + ')'; }), 'and') + '.'; }
    return { cs: cs, en: en, hl: z === 0 ? hl : { cs: (z > 0 ? 'dovoz ' : 'vývoz ') + hl, en: (z > 0 ? 'import ' : 'export ') + hl } };
  } },
  { id: 'mix', q: { cs: 'Z čeho se teď v Česku vyrábí elektřina?', en: 'What is Czech electricity being made from right now?' }, a: function (N, H, f) {
    var g = askGen(N); if (!g) return null;
    var L = ASK_SRC.filter(function (x) { return g.s[x[0]] / g.sum >= 0.005; }).sort(function (x, y) { return g.s[y[0]] - g.s[x[0]]; });
    var T = askT(g.t, f), it = function (i) { return function (x) { var p = f.nf(Math.round(100 * g.s[x[0]] / g.sum), 0); return x[i] + ' ' + p + (i === 1 ? '\u00a0%' : '%'); }; };
    return { cs: 'České elektrárny dodávají ' + askMW(g.sum, f) + ' (čtvrthodina od ' + T.cs + '). Podíly zdrojů: ' + askJoin(L.map(it(1)), 'a') + '.', en: 'Czech power plants are supplying ' + askMW(g.sum, f) + ' (quarter-hour from ' + T.en + '). By source: ' + askJoin(L.map(it(2)), 'and') + '.', hl: askMW(g.sum, f) };
  } },
  { id: 'lowcarbon', q: { cs: 'Kolik elektřiny je teď z nízkoemisních zdrojů?', en: 'How much of the electricity is low-carbon right now?' }, a: function (N, H, f) {
    var g = askGen(N); if (!g) return null;
    var k = ['nuclear', 'hydro', 'wind', 'solar'], v = k.reduce(function (s, x) { return s + Math.max(0, g.s[x] || 0); }, 0), p = f.nf(100 * v / g.sum, 0), T = askT(g.t, f), n = f.nf(100 * Math.max(0, g.s.nuclear) / g.sum, 0);
    return { cs: 'Z nízkoemisních zdrojů (jádro, voda, vítr a slunce) pochází ' + p + '\u00a0% české výroby, tedy ' + askMW(v, f) + ' z ' + askMW(g.sum, f) + ' (čtvrthodina od ' + T.cs + '). Samotné jádro má ' + n + '\u00a0%. Přečerpávací a ostatní zdroje mezi nízkoemisní nepočítáme.', en: 'Low-carbon sources (nuclear, hydro, wind and solar) provide ' + p + '% of Czech generation, ' + askMW(v, f) + ' out of ' + askMW(g.sum, f) + ' (quarter-hour from ' + T.en + '). Nuclear alone makes up ' + n + '%. Pumped storage and other sources are not counted as low-carbon here.', hl: p + '\u00a0%' };
  } },
  { id: 'coal', q: { cs: 'Kolik elektřiny je teď z uhlí?', en: 'How much of the electricity comes from coal right now?' }, a: function (N, H, f) {
    var g = askGen(N); if (!g) return null; var p = f.nf(100 * g.s.coal / g.sum, 0), T = askT(g.t, f);
    return { cs: 'Uhelné elektrárny dodávají ' + askMW(g.s.coal, f) + ', což je ' + p + '\u00a0% české výroby (čtvrthodina od ' + T.cs + ').', en: 'Coal plants are supplying ' + askMW(g.s.coal, f) + ', or ' + p + '% of Czech generation (quarter-hour from ' + T.en + ').', hl: p + '\u00a0%' };
  } },
  { id: 'frequency', q: { cs: 'Je frekvence sítě v pořádku?', en: 'Is the grid frequency all right?' }, a: function (N, H, f) {
    var x = askLast(N, N && N.freq); if (!x) return null;
    var d = (x.v - 50) * 1000, r = Math.round(d), ok = Math.abs(r) <= 50, hz = askU(x.v, 3, 'Hz', f), T = askT(x.t, f), D = f.nf(Math.abs(r), 0) + '\u00a0mHz';
    var c = r === 0 ? 'přesně na jmenovitých 50\u00a0Hz' : D + (r > 0 ? ' nad' : ' pod') + ' jmenovitými 50\u00a0Hz', e = r === 0 ? 'exactly at the nominal 50\u00a0Hz' : D + (r > 0 ? ' above' : ' below') + ' the nominal 50\u00a0Hz';
    return { cs: (ok ? 'Ano, frekvence je ' : 'Frekvence je teď vychýlená víc než obvykle: ') + hz + ' (' + T.cs + '), tedy ' + c + '. Za běžné tu bereme odchylky do ±50\u00a0mHz; je to naše orientační hranice, ne úřední hodnocení.', en: (ok ? 'Yes, the frequency is ' : 'The frequency is further off than usual: ') + hz + ' (' + T.en + '), ' + e + '. We treat deviations within ±50\u00a0mHz as normal; that is our own rough guide, not an official assessment.', hl: hz };
  } },
  { id: 'imbalance', q: { cs: 'Má soustava teď elektřiny nedostatek, nebo přebytek?', en: 'Is the system short of power or in surplus?' }, a: function (N, H, f) {
    var x = askLast(N, N && N.imb); if (!x) return null;
    var z = Math.round(x.v), A = askMW(Math.abs(z), f), T = askT(x.t, f), ip = N.imbPrice, s = Math.abs(z) < 20 ? 0 : Math.sign(z);
    var cs = s === 0 ? 'Soustava je téměř vyrovnaná, odchylka je jen ' + askMW(z, f) : s > 0 ? 'Soustava má přebytek ' + A : 'Soustavě chybí ' + A, en = s === 0 ? 'The system is almost balanced, only ' + askMW(z, f) + ' off' : s > 0 ? 'The system has a surplus of ' + A : 'The system is short by ' + A;
    cs += ' (' + T.cs + ').' + (s ? ' Takové odchylky jsou běžné a ČEPS je průběžně vyrovnává regulační energií.' : ''); en += ' (' + T.en + ').' + (s ? ' Such deviations are routine and the operator ČEPS keeps evening them out with balancing energy.' : '');
    if (ip && askNum(ip.v)) { var iv = typeof ip.iv === 'string' ? ip.iv.replace('-', '–') : ''; cs += ' Poslední známá cena odchylky je ' + askU(ip.v, 0, 'Kč/MWh', f) + (iv ? ' (interval ' + iv + ')' : '') + '.'; en += ' The latest known imbalance price is ' + askU(ip.v, 0, 'CZK/MWh', f) + (iv ? ' (interval ' + iv + ')' : '') + '.'; }
    return { cs: cs, en: en, hl: s === 0 ? { cs: 'vyrovnaná', en: 'balanced' } : { cs: (s > 0 ? 'přebytek ' : 'nedostatek ') + A, en: (s > 0 ? 'surplus ' : 'shortage ') + A } };
  } },
  { id: 'loadcmp', q: { cs: 'Spotřebováváme víc elektřiny než včera touto dobou?', en: 'Are we using more electricity than at this time yesterday?' }, a: function (N, H, f) {
    var x = askLast(N, N && N.load); if (!x) return null;
    var avg = function (arr, t0, from) { var s = 0, n = 0; for (var i = 0; i < 15; i++) { var v = arr[from - t0 + i]; if (askNum(v)) { s += v; n++; } } return n >= 8 ? s / n : null; };
    var T = askT(x.t, f), hl = askMW(x.v, f), base = { cs: 'Česko teď spotřebovává ' + hl + ' (' + T.cs + ').', en: 'Czechia is using ' + hl + ' (' + T.en + ').', hl: hl };
    var q = Math.floor((x.t - 14) / 15) * 15, c = avg(N.load, N.t0, q), y = q - 1440; y += askOff(q) - askOff(y);
    var p = H && askNum(H.t0) ? askArr(H.load)[Math.round((y - H.t0) / (H.step || 15))] : null; if (!askNum(p)) p = avg(N.load, N.t0, y);
    if (c === null || !askNum(p) || p <= 0) return base;
    var d = c - p, r = 100 * d / p, D = askMW(Math.abs(d), f), w = Math.abs(r) < 0.5, R = f.nf(Math.abs(r), 1);
    return { cs: base.cs + ' ' + (w ? 'Ve čtvrthodině od ' + askT(q, f).cs + ' byla spotřeba prakticky stejná jako o den dříve ve stejnou dobu.' : 'Ve čtvrthodině od ' + askT(q, f).cs + ' byla průměrná spotřeba ' + askMW(c, f) + ', o ' + D + ' (' + R + '\u00a0%) ' + (d > 0 ? 'vyšší' : 'nižší') + ' než o den dříve ve stejnou dobu (' + askMW(p, f) + ').'), en: base.en + ' ' + (w ? 'In the quarter-hour from ' + askT(q, f).en + ' the load was practically the same as a day earlier.' : 'In the quarter-hour from ' + askT(q, f).en + ' the average load was ' + askMW(c, f) + ', ' + D + ' (' + R + '%) ' + (d > 0 ? 'higher' : 'lower') + ' than at the same time a day earlier (' + askMW(p, f) + ').'), hl: (w ? '±' : d > 0 ? '+' : '−') + R + '\u00a0%' };
  } },
  { id: 'solar', q: { cs: 'Kolik teď vyrábějí solární elektrárny?', en: 'How much are solar plants producing now?' }, a: function (N, H, f) { return askRenew(N, f, 'solar', 'Solární elektrárny', 'Solar plants'); } },
  { id: 'wind', q: { cs: 'Kolik teď vyrábějí větrné elektrárny?', en: 'How much are wind farms producing now?' }, a: function (N, H, f) { return askRenew(N, f, 'wind', 'Větrné elektrárny', 'Wind farms'); } },
  { id: 'orlik', q: { cs: 'Co dělá přehrada Orlík?', en: 'What is the Orlík reservoir doing?' }, a: function (N, H, f) {
    var d = askDam(N, 'orlik'); if (!d || !askNum(d.h) || !askNum(d.t)) return null;
    var T = askT(d.t, f), m = f.nf(d.h, 2), cs = 'Hladina Orlíku je ' + m + '\u00a0m\u00a0n.\u00a0m. (' + T.cs + ').', en = 'The Orlík level is ' + m + '\u00a0m above sea level (' + T.en + ').';
    if (askNum(d.qin) && askNum(d.qout)) {
      var b = d.qin - d.qout, eq = Math.abs(b) < 3, I = askU(d.qin, 0, 'm³/s', f), O = askU(d.qout, 0, 'm³/s', f);
      cs += ' Přítok je ' + I + ' a odtok ' + O + ', takže přehrada ' + (eq ? 'vodu ani výrazně nezadržuje, ani neupouští.' : b > 0 ? 'teď vodu zadržuje.' : 'teď vodu upouští.');
      en += ' Inflow is ' + I + ' and outflow ' + O + ', so the reservoir is ' + (eq ? 'roughly in balance.' : b > 0 ? 'storing water.' : 'releasing water.');
    }
    var o = null; askArr(N.damDay).forEach(function (x) { var v = x && x[1] && x[1].orlik; if (!o && v && askNum(v[0]) && x[0] < d.t - 120) o = { t: x[0], h: v[0] }; });
    if (o) { var c = Math.round((d.h - o.h) * 100), S = askT(o.t, f); cs += ' Od ' + S.cs + (c === 0 ? ' se hladina nezměnila.' : ' hladina ' + (c > 0 ? 'stoupla' : 'klesla') + ' o ' + Math.abs(c) + '\u00a0cm.'); en += ' Since ' + S.en + (c === 0 ? ' the level has not changed.' : ' it has ' + (c > 0 ? 'risen' : 'fallen') + ' by ' + Math.abs(c) + '\u00a0cm.'); }
    return { cs: cs, en: en, hl: { cs: m + '\u00a0m\u00a0n.\u00a0m.', en: m + '\u00a0m' } };
  } },
  { id: 'praha', q: { cs: 'Kolik vody teče Vltavou v Praze?', en: 'How much water is the Vltava carrying in Prague?' }, a: function (N, H, f) {
    var D = N && N.dams; if (!D || !askNum(D.praha) || !askNum(D.t)) return null;
    var T = askT(D.t, f), q = askU(D.praha, 0, 'm³/s', f), v = askDam(N, 'vrane'), cs = 'Vltavou v Praze protéká ' + q + ' (' + T.cs + ').', en = 'The Vltava in Prague is carrying ' + q + ' (' + T.en + ').';
    if (v && askNum(v.qout)) { var o = askU(v.qout, 0, 'm³/s', f); cs += ' Z Vraného, poslední přehrady kaskády nad Prahou, odtéká ' + o + '; zbytek přinášejí hlavně Berounka a Sázava.'; en += ' Vrané, the last dam of the cascade above Prague, is releasing ' + o + '; most of the rest comes from the Berounka and Sázava rivers.'; }
    return { cs: cs, en: en, hl: q };
  } },
  { id: 'warnings', q: { cs: 'Platí teď nějaké výstrahy ČHMÚ?', en: 'Are any weather warnings in force?' }, a: function (N, H, f) {
    if (!N || !Array.isArray(N.warn)) return null;
    var n = askNow(), R = { Extreme: 3, Severe: 2, Moderate: 1 }, m = {}, W = N.src && N.src.warn, t = W && (W.ok || W.t), T = askNum(t) ? askT(Math.floor(t / 60000), f) : null;
    N.warn.forEach(function (w) {
      if (!w || !(w.ev || w.en)) return; var on = askNum(w.on) ? w.on / 60000 : -Infinity, ex = askNum(w.ex) ? w.ex / 60000 : Infinity; if (ex <= n) return;
      var k = (on > n ? 1 : 0) + '|' + (w.ev || w.en), o = m[k]; if (!o) m[k] = { cs: w.ev || w.en, en: w.en ? w.en.toLowerCase().replace(/^(\w+) (.+?)[ -]related impact$/, '$2 warning ($1 impact)').replace(/^./, function (c) { return c.toUpperCase(); }) : w.ev, on: on, ex: ex, r: R[w.sev] || 0, fut: on > n }; else { o.ex = Math.max(o.ex, ex); o.on = Math.min(o.on, on); }
    });
    var A = Object.values(m), c = A.filter(function (x) { return !x.fut; }).sort(function (a, b) { return b.r - a.r; }), u = A.filter(function (x) { return x.fut; }).sort(function (a, b) { return a.on - b.on; });
    var till = function (x, l) { return isFinite(x.ex) ? (l === 'cs' ? ' (do ' : ' (until ') + askT(x.ex, f)[l] + ')' : ''; }, st = function (l) { return T ? (l === 'cs' ? ' Výstrahy načteny: ' : ' Warnings fetched: ') + T[l] + '.' : ''; };
    var low = function (s) { return s.charAt(0).toLowerCase() + s.slice(1); };
    var cs = c.length ? 'Aspoň v části Česka teď platí: ' + askJoin(c.map(function (x) { return low(x.cs) + till(x, 'cs'); }), 'a') + '.' : 'Teď neplatí žádná výstraha ČHMÚ.', en = c.length ? 'In force in at least part of Czechia: ' + askJoin(c.map(function (x) { return low(x.en) + till(x, 'en'); }), 'and') + '.' : 'No weather warning is in force right now.';
    if (u.length) { cs += ' Později začne platit: ' + askJoin(u.map(function (x) { return low(x.cs) + ' (od ' + askT(x.on, f).cs + ')'; }), 'a') + '.'; en += ' Coming later: ' + askJoin(u.map(function (x) { return low(x.en) + ' (from ' + askT(x.on, f).en + ')'; }), 'and') + '.'; }
    return { cs: cs + st('cs'), en: en + st('en'), hl: c.length ? { cs: c[0].cs, en: c[0].en } : { cs: 'žádné', en: 'none' } };
  } },
  { id: 'outages', q: { cs: 'Které elektrárenské bloky jsou mimo provoz?', en: 'Which power plant units are out of service?' }, a: function (N, H, f) {
    if (!N || !Array.isArray(N.outages)) return { cs: 'To teď nevíme: zdroj dat o odstávkách elektráren není připojený. Chybějící údaj neznamená, že všechny bloky běží.', en: 'We cannot tell: the source of power plant outage data is not connected. Missing data does not mean that every unit is running.', hl: { cs: 'bez dat', en: 'no data' } };
    var n = askNow(), L = N.outages.filter(function (o) {
      if (!o || o.active === false) return false; var a = askTime(o.from), b = askTime(o.to);
      return o.active === true || ((a === null || a <= n) && (b === null || b > n));
    }), lost = function (o) { return askNum(o.nominal) ? Math.max(0, o.nominal - (askNum(o.avail) ? o.avail : 0)) : 0; };
    if (!L.length) return { cs: 'V připojeném zdroji teď není hlášená žádná probíhající odstávka.', en: 'The connected source reports no ongoing outage.', hl: '0' };
    L.sort(function (a, b) { return lost(b) - lost(a); }); var sum = L.reduce(function (s, o) { return s + lost(o); }, 0), K = L.slice(0, 5), more = L.length - K.length;
    var one = function (l) { return function (o) { var c = l === 'cs', e = askTime(o.to), x = []; if (lost(o)) x.push('−' + askMW(lost(o), f)); if (typeof o.planned === 'boolean') x.push(o.planned ? (c ? 'plánovaná' : 'planned') : (c ? 'neplánovaná' : 'unplanned')); if (e !== null) x.push((c ? 'do ' : 'until ') + askT(e, f)[l]); return (o.unit || o.plant || (c ? 'neuvedený blok' : 'unnamed unit')) + (x.length ? ' (' + x.join(', ') + ')' : ''); }; };
    return { cs: 'Zcela nebo zčásti mimo provoz (hlášené odstávky: ' + L.length + (sum ? ', celkem chybí ' + askMW(sum, f) : '') + '): ' + K.map(one('cs')).join('; ') + (more > 0 ? '; další odstávky: ' + more : '') + '. Stav k\u00a0času ' + f.time(n) + '.', en: 'Fully or partly out of service (reported outages: ' + L.length + (sum ? ', ' + askMW(sum, f) + ' missing in total' : '') + '): ' + K.map(one('en')).join('; ') + (more > 0 ? '; and ' + more + ' more' : '') + '. As of ' + f.time(n) + '.', hl: sum ? '−' + askMW(sum, f) : String(L.length) };
  } },
  { id: 'weather', q: { cs: 'Kde je teď nejtepleji a kde nejvíc fouká?', en: 'Where is it warmest and windiest right now?' }, a: function (N, H, f) {
    var X = N && N.wx, w = null, g = null; if (!X) return null;
    for (var k in ASK_CITY) { var x = X[k]; if (!x || !askNum(x.t)) continue; if (askNum(x.T) && (!w || x.T > w.T)) w = { k: k, T: x.T, t: x.t }; if (askNum(x.F) && (!g || x.F > g.F)) g = { k: k, F: x.F, G: x.G, t: x.t }; }
    if (!w && !g) return null; var cs = [], en = [], c, t;
    if (w) { c = ASK_CITY[w.k]; t = askU(w.T, 1, '°C', f); cs.push('Ze sledovaných krajských měst je nejtepleji ' + c[0] + ', ' + t + ' (' + askT(w.t, f).cs + ').'); en.push('Of the regional capitals we follow, ' + c[1] + ' is the warmest at ' + t + ' (' + askT(w.t, f).en + ').'); }
    if (g) { c = ASK_CITY[g.k]; t = askU(g.F, 1, 'm/s', f); var G = askNum(g.G) ? askU(g.G, 1, 'm/s', f) : null; cs.push('Nejvíc fouká ' + c[0] + ': ' + t + (G ? ', v nárazech ' + G : '') + ' (' + askT(g.t, f).cs + ').'); en.push('The strongest wind is in ' + c[1] + ': ' + t + (G ? ', gusting to ' + G : '') + ' (' + askT(g.t, f).en + ').'); }
    return { cs: cs.join(' '), en: en.join(' '), hl: w ? askU(w.T, 1, '°C', f) : askU(g.F, 1, 'm/s', f) };
  } }
];
/* Neúplná nebo poškozená data nesmí shodit stránku. */
QUESTIONS.forEach(function (q) {
  var a = q.a; q.a = function (N, H, f) { try { return a(N || {}, H || null, f); } catch (e) { if (typeof console !== 'undefined') console.warn('ask ' + q.id, e); return null; } };
});

function records(N, f) {
  var r = [], m = askMidnight(askNow()), F = N && N.flows && N.flows.SUM && N.flows.SUM.a, q = askDay(N, 0);
  var add = function (id, cs, en, x, val) { if (x) r.push({ id: id, label: { cs: cs, en: en }, val: val(x.v), t: x.t }); };
  var mw = function (v) { return askMW(Math.abs(v), f); }, hz = function (v) { return askU(v, 3, 'Hz', f); }, eur = function (v) { return askU(v, 1, 'EUR/MWh', f); };
  var pick = function (s) { return q.reduce(function (b, x) { return !b || s * x.v > s * b.v ? x : b; }, null); };
  var ex = askExt(N, F, m, -1), im = askExt(N, F, m, 1), so = askGenMax(N, 'solar', m), wi = askGenMax(N, 'wind', m);
  add('loadMax', 'Nejvyšší spotřeba', 'Highest load', askExt(N, N && N.load, m, 1), mw);
  add('loadMin', 'Nejnižší spotřeba', 'Lowest load', askExt(N, N && N.load, m, -1), mw);
  add('freqMax', 'Nejvyšší frekvence', 'Highest frequency', askExt(N, N && N.freq, m, 1), hz);
  add('freqMin', 'Nejnižší frekvence', 'Lowest frequency', askExt(N, N && N.freq, m, -1), hz);
  add('exportMax', 'Největší vývoz', 'Largest export', ex && ex.v < 0 ? ex : null, mw);
  add('importMax', 'Největší dovoz', 'Largest import', im && im.v > 0 ? im : null, mw);
  add('solarMax', 'Nejvyšší solární výroba', 'Peak solar output', so && so.v > 0 ? so : null, mw);
  add('windMax', 'Nejvyšší větrná výroba', 'Peak wind output', wi && wi.v > 0 ? wi : null, mw);
  add('priceMax', 'Nejvyšší cena dne', 'Highest price of the day', pick(1), eur);
  add('priceMin', 'Nejnižší cena dne', 'Lowest price of the day', pick(-1), eur);
  return r;
}

/* Minutová hodnota pro upozornění: starší než 2 h před koncem řady se nepoužije. */
function askFresh(x) { return x && x.age <= 120 ? x.v : null; }
function askDamVal(id, k) { return function (N) { var d = askDam(N, id); return d && askNum(d[k]) ? d[k] : null; }; }
var ALERT_METRICS = [
  { id: 'load', name: { cs: 'Spotřeba', en: 'Load' }, unit: 'MW', dec: 0, get: function (N) { return askFresh(askLast(N, N && N.load)); }, def: { op: '>', v: 10000 } },
  { id: 'freqdev', name: { cs: 'Odchylka frekvence (absolutně)', en: 'Frequency deviation (absolute)' }, unit: 'mHz', dec: 0, get: function (N) { var v = askFresh(askLast(N, N && N.freq)); return v === null ? null : Math.round(Math.abs(v - 50) * 1e4) / 10; }, def: { op: '>', v: 50 } },
  { id: 'price', name: { cs: 'Aktuální cena elektřiny', en: 'Current electricity price' }, unit: 'EUR/MWh', dec: 1, get: function (N) { var p = askPriceNow(N); return p ? p.v : null; }, def: { op: '<', v: 0 } },
  { id: 'export', name: { cs: 'Čistý vývoz', en: 'Net export' }, unit: 'MW', dec: 0, get: function (N) { var v = askFresh(askSum(N)); return v === null ? null : Math.max(0, -v); }, def: { op: '>', v: 3000 } },
  { id: 'import', name: { cs: 'Čistý dovoz', en: 'Net import' }, unit: 'MW', dec: 0, get: function (N) { var v = askFresh(askSum(N)); return v === null ? null : Math.max(0, v); }, def: { op: '>', v: 1500 } },
  { id: 'solar', name: { cs: 'Výkon slunečních elektráren', en: 'Solar output' }, unit: 'MW', dec: 0, get: function (N) { var x = askGenLast(N, 'solar'); return x ? x.v : null; }, def: { op: '>', v: 2000 } },
  { id: 'wind', name: { cs: 'Výkon větrných elektráren', en: 'Wind output' }, unit: 'MW', dec: 0, get: function (N) { var x = askGenLast(N, 'wind'); return x ? x.v : null; }, def: { op: '>', v: 250 } },
  { id: 'coal', name: { cs: 'Podíl uhlí na výrobě', en: 'Coal share of generation' }, unit: '%', dec: 0, get: function (N) { var g = askGen(N); return g ? 100 * g.s.coal / g.sum : null; }, def: { op: '>', v: 50 } },
  { id: 'imbalance', name: { cs: 'Odchylka soustavy (absolutně)', en: 'System imbalance (absolute)' }, unit: 'MW', dec: 0, get: function (N) { var v = askFresh(askLast(N, N && N.imb)); return v === null ? null : Math.abs(v); }, def: { op: '>', v: 300 } },
  { id: 'orlik', name: { cs: 'Hladina Orlíku', en: 'Orlík level' }, unit: 'm n. m.', dec: 2, get: askDamVal('orlik', 'h'), def: { op: '>', v: 352 } },
  { id: 'slapy', name: { cs: 'Hladina Slap', en: 'Slapy level' }, unit: 'm n. m.', dec: 2, get: askDamVal('slapy', 'h'), def: { op: '<', v: 265 } },
  { id: 'vrane', name: { cs: 'Odtok z Vraného', en: 'Vrané outflow' }, unit: 'm³/s', dec: 0, get: askDamVal('vrane', 'qout'), def: { op: '>', v: 200 } },
  { id: 'praha', name: { cs: 'Průtok Vltavy v Praze', en: 'Vltava flow in Prague' }, unit: 'm³/s', dec: 0, get: function (N) { var D = N && N.dams; return D && askNum(D.praha) ? D.praha : null; }, def: { op: '>', v: 400 } }
];
