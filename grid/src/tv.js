/* Televize (Google TV, Chromecast, prohlížeč v TV) a aplikace v telefonu. Načítá se po app.js, sdílí jeho proměnné. */
const TVP = Object.assign({ rot: true, on: ['all', 'num', 'map', 'casc', 'mix', 'load', 'price'], one: 'all', sec: 20, os: 0 }, store.get('tv', {}));
const sec = i => document.querySelectorAll('#bot>section')[i - 1], big = el => { if (maxed !== el) maxTile(el); };
const ZOOMS = [[3.4, 14.35, 49.62], [3, 13.5, 50.42], [2.6, 16.5, 49.1], [2.8, 18, 49.75]]; let zi = 0, di = 0;
const TVS = {
  all: [['Vše najednou', 'Everything at once'], () => zoomTo(1)],
  num: [['Velká čísla', 'Big numbers'], () => big($('#kpi'))],
  map: [['Mapa', 'Map'], () => { big(mp); zoomTo(1); TV.h2 = setTimeout(() => { const z = ZOOMS[zi++ % ZOOMS.length]; zoomTo(z[0], ...pr(z[1], z[2])); }, TVP.sec * 500); }],
  casc: [['Vltavská kaskáda', 'Vltava cascade'], () => openM('vlt')],
  mix: [['Výroba podle zdroje', 'Generation by source'], () => big($('#right'))],
  load: [['Spotřeba a výroba', 'Demand and generation'], () => big(sec(1))],
  price: [['Cena elektřiny', 'Electricity price'], () => big(sec(2))],
  dam: [['Řezy elektráren', 'Plant sections'], () => openM('dam:' + DORD[di++ % DORD.length], true)]
};
const TV = { i: 0, pause: false, fs: false, h: 0, h2: 0 }, tvm = $('#tvm');
const tvList = () => { const l = TVP.rot ? Object.keys(TVS).filter(k => TVP.on.includes(k)) : [TVP.one]; return l.length ? l : ['all']; };
const tvSave = () => store.set('tv', TVP);
function tvShow(d = 0) {
  if (!tv) return; clearTimeout(TV.h); clearTimeout(TV.h2); const l = tvList(); const j = TV.jump; TV.jump = null; if (!j) TV.i = ((TV.i + d) % l.length + l.length) % l.length; else if (l.includes(j)) TV.i = l.indexOf(j); const k = TV.k = j || l[TV.i];
  if (dlg.open) dlg.close(); if (maxed) maxTile(maxed); zoomTo(1); document.body.dataset.scr = k; TVS[k][1](); tvBar();
  if (!TV.pause && (l.length > 1 || j || k === 'map' || k === 'dam')) TV.h = setTimeout(() => tvShow(1), TVP.sec * 1000);
}
function tvBar() {
  const l = tvList(), many = l.length > 1; $('#tvc').innerHTML = `<span>${TVS[TV.k || l[TV.i]][0][lang === 'cs' ? 0 : 1]}${many ? ` <i>${TV.i + 1}/${l.length}</i>` : ''}</span>` + (many ? `<button data-t="-1" aria-label="${L('Předchozí', 'Previous')}">‹</button><button data-t="p" aria-label="${TV.pause ? L('Pokračovat', 'Resume') : L('Pozastavit', 'Pause')}">${TV.pause ? '▶' : '❚❚'}</button><button data-t="1" aria-label="${L('Další', 'Next')}">›</button>` : '') + `<button data-t="m">${L('Nabídka', 'Menu')}</button>`;
}
$('#tvc').onclick = e => { const b = e.target.closest('button')?.dataset.t; if (b === 'p') { TV.pause = !TV.pause; tvShow(); } else if (b === 'm') tvMenu(); else if (b) tvShow(+b); };
async function tvOn(fs = true) {
  if (tvm.open) tvm.close(); if (dlg.open) dlg.close(); if (maxed) maxTile(maxed); if (RT != null) rpStop(); document.body.classList.add('tv'); document.documentElement.classList.add('tvm'); tv = 1; TV.i = 0; TV.pause = false;
  try { history.replaceState(history.state, '', '#tv'); } catch { }
  if (fs && !document.fullscreenElement) try { await document.documentElement.requestFullscreen(); TV.fs = true; } catch { }
  tvLock(); size(); render(); tvShow(); wake();
}
async function tvLock() { try { if (tv && !document.hidden) lock = await navigator.wakeLock.request('screen'); } catch { } }
document.addEventListener('visibilitychange', tvLock);
function tvOff() {
  if (!tv) return; tv = 0; clearTimeout(TV.h); clearTimeout(TV.h2); if (tvm.open) tvm.close(); if (dlg.open) dlg.close(); if (maxed) maxTile(maxed); document.body.classList.remove('tv', 'idle'); delete document.body.dataset.scr; document.documentElement.classList.remove('tvm'); zoomTo(1);
  lock?.release().catch(() => { }); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); TV.fs = false; try { history.replaceState(history.state, '', location.pathname + location.search); } catch { } size(); render();
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && TV.fs) tvOff(); });
// ovládací lišta se po chvíli klidu ztlumí
let idleH; function wake() { document.body.classList.remove('idle'); clearTimeout(idleH); if (tv) idleH = setTimeout(() => document.body.classList.add('idle'), 6000); }
for (const ev of ['pointermove', 'pointerdown', 'keydown']) addEventListener(ev, wake, { passive: true });
// klepnutí do obrazovky (třeba na graf) střídání na minutu podrží
// první stisk na televizi skryje lištu prohlížeče (přes celou obrazovku jde obálka, ne vnitřní rámec)
let fsTry = false; document.addEventListener('click', e => { if (!tv || !TVD || fsTry || !e.isTrusted || self === top) return; fsTry = true; try { top.document.documentElement.requestFullscreen()?.catch?.(() => { }); } catch { } }, true);
document.addEventListener('click', e => { if (tv && TVD && e.isTrusted && !e.target.closest('#tvc,#tvm')) { e.preventDefault(); e.stopPropagation(); return tvMenu(); } // na televizi s kurzorem otevře klepnutí kamkoli nabídku
  if (!tv || !e.isTrusted || e.target.closest('#tvc,#tvm')) return; clearTimeout(TV.h); clearTimeout(TV.h2); if (!TV.pause) TV.h = setTimeout(() => tvShow(1), 60000); }, true);

// rozměry okna do nabídky, ať jde z fotky televize poznat, co prohlížeč hlásí
function tvSize() { let w = window; try { if (top.innerWidth) w = top; } catch { } return `${w.innerWidth} × ${w.innerHeight}, ${Math.round(w.devicePixelRatio * 100) / 100}×, ${screen.width} × ${screen.height}`; }
function tvMenu() {
  const g = lang === 'cs' ? 0 : 1, ck = (k, n) => `<button class="chip" data-o="${k}" aria-pressed="${TVP.rot ? TVP.on.includes(k) : TVP.one === k}">${n}</button>`, ch = (a, v, n) => `<button class="chip" data-s="${a}" data-v="${v}" aria-pressed="${String(TVP[a]) === String(v)}">${n}</button>`, foc = document.activeElement?.closest?.('#tvm') && [...tvm.querySelectorAll('button')].indexOf(document.activeElement);
  tvm.innerHTML = `<div class="dl"><header><h2>${L('Zobrazení na televizi', 'TV display')}</h2><button class="x" data-x aria-label="${t('close')}">×</button></header>
  ${tv ? `<h3>${L('Přejít hned na', 'Go to')}</h3><div class="ro">${Object.entries(TVS).map(([k, v]) => `<button class="chip" data-j="${k}">${v[0][g]}</button>`).join('')}</div>` : ''}
  <h3>${L('Způsob', 'Mode')}</h3><div class="ro">${ch('rot', true, L('Střídat obrazovky', 'Rotate screens'))}${ch('rot', false, L('Jedna stálá obrazovka', 'One fixed screen'))}</div>
  <h3>${TVP.rot ? L('Které obrazovky střídat', 'Screens to rotate') : L('Která obrazovka', 'Which screen')}</h3><div class="ro">${Object.entries(TVS).map(([k, v]) => ck(k, v[0][g])).join('')}</div>
  ${TVP.rot || ['map', 'dam'].includes(TVP.one) ? `<h3>${L('Jak dlouho', 'How long')}</h3><div class="ro">${[10, 20, 30, 60].map(s => ch('sec', s, s + ' s')).join('')}</div>` : ''}
  <h3>${L('Okraj, když televize obraz ořezává', 'Margin, if the TV crops the picture')}</h3><div class="ro">${[0, 2, 4].map(s => ch('os', s, s ? s + ' %' : L('žádný', 'none'))).join('')}</div>
  <div class="ro" style="margin-top:.6rem"><button class="pri" data-go>${tv ? L('Pokračovat', 'Continue') : L('Spustit tady', 'Start here')}</button>${!tv && canCast() ? `<button class="chip" data-cast>${L('Poslat na televizi', 'Send to TV')}</button>` : ''}${tv ? `<button class="chip" data-off>${t('exit')}</button>` : ''}<button class="chip" data-lang>${lang === 'cs' ? 'English' : 'Česky'}</button></div>
  <p class="mu">${tv ? L('Ovladač s kurzorem: klepni kamkoli a otevře se tahle nabídka, obrazovky přepínají tlačítka vpravo dole. Ovladač bez kurzoru: šipky vlevo a vpravo přepínají obrazovku, OK pozastaví, nahoru nebo dolů otevře tuhle nabídku.', 'Remote with a cursor: click anywhere to open this menu, the buttons at the bottom right switch screens. Remote without a cursor: left and right switch screens, OK pauses, up or down opens this menu.') : L('V prohlížeči přímo na televizi otevři adresu <b>vit20041.github.io/vltavska-kaskada/tv</b>. Z počítače jde poslat i celá karta: v Chromu nabídka ⋮, Odeslat, uložit a sdílet, Odeslat.', 'In a browser on the TV itself open <b>vit20041.github.io/vltavska-kaskada/tv</b>. From a computer you can also cast the tab: Chrome menu ⋮, Cast, save and share, Cast.')}${tv ? ` <span style="opacity:.6">(${tvSize()})</span>` : ''}</p></div>`;
  clearTimeout(TV.h); if (!tvm.open) tvm.showModal(); const bs = tvm.querySelectorAll('button'); (foc >= 0 && bs[foc] || tvm.querySelector('[data-go]')).focus();
}
tvm.onclick = e => {
  if (e.target === tvm) return tvm.close(); const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.x != null) return tvm.close(); if (d.off != null) return tvOff(); if (d.cast != null) return castTv(); if (d.go != null) return tv ? tvm.close() : tvOn();
  if (d.j) { TV.jump = d.j; return tvm.close(); }
  if (d.lang != null) { $('#bLang').click(); return tvMenu(); }
  if (d.o) { if (!TVP.rot) TVP.one = d.o; else if (TVP.on.includes(d.o)) { if (TVP.on.length > 1) TVP.on = TVP.on.filter(k => k !== d.o); } else TVP.on.push(d.o); } else if (d.s) TVP[d.s] = d.s === 'rot' ? d.v === 'true' : +d.v;
  TV.i = 0; tvSave(); tvOs(); tvMenu();
};
tvm.addEventListener('close', () => { if (tv) { tvShow(); } });
const tvOs = () => { document.documentElement.style.setProperty('--os', TVP.os + 'vmin'); if (tv) size(); }; tvOs();

// odeslání do Chromecastu přímo z Chromu v počítači (Presentation API)
const TVURL = 'https://vit20041.github.io/vltavska-kaskada/energie-zive.html#tv', canCast = () => 'PresentationRequest' in window && isSecureContext && !TVD && !mobQ();
async function castTv() { try { await new PresentationRequest([TVURL]).start(); tvm.close(); } catch (e) { if (e.name !== 'NotAllowedError' && e.name !== 'AbortError') say(L('Televizi se nepodařilo najít. Zkus v Chromu nabídku ⋮, Odeslat, uložit a sdílet, Odeslat.', 'No TV found. Try the Chrome menu ⋮, Cast, save and share, Cast.')); } }

// šipky na ovladači
function step2d(dir) {
  const root = tvm.open ? tvm : dlg.open ? dlg : document, a = document.activeElement, all = [...root.querySelectorAll('button:not(:disabled),a[href],select,input,[tabindex="0"]')].filter(x => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'); if (!all.length) return;
  if (!a || a === document.body || !root.contains(a)) return all[0].focus(); const r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, h = dir === 'ArrowLeft' || dir === 'ArrowRight', sg = dir === 'ArrowRight' || dir === 'ArrowDown' ? 1 : -1; let best = null, bd = 1e9;
  for (const x of all) { if (x === a) continue; const q = x.getBoundingClientRect(), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy, m = (h ? dx : dy) * sg, o = h ? Math.max(0, Math.max(q.top - r.bottom, r.top - q.bottom)) + Math.abs(dy) * .3 : Math.max(0, Math.max(q.left - r.right, r.left - q.right)) + Math.abs(dx) * .3; if (m < 4) continue; const s = m + o * 3; if (s < bd) { bd = s; best = x; } }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
}
addEventListener('keydown', e => {
  const k = !e.key || e.key === 'Unidentified' ? { 13: 'Enter', 23: 'Enter', 27: 'Escape', 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown' }[e.keyCode] || '' : e.key, arrow = k.startsWith('Arrow'), inp = e.target.matches?.('input,select,textarea'); if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (tv && !tvm.open) {
    if (k === 'ArrowRight' || k === 'MediaTrackNext' || k === 'ChannelUp') tvShow(1); else if (k === 'ArrowLeft' || k === 'MediaTrackPrevious' || k === 'ChannelDown') tvShow(-1); else if ((k === 'Enter' || k === ' ') && !e.target.closest?.('#tvc') || k === 'MediaPlayPause') { TV.pause = !TV.pause; tvShow(); } else if (['ArrowUp', 'ArrowDown', 'Escape', 'GoBack', 'BrowserBack', 'ContextMenu'].includes(k)) tvMenu(); else return;
    e.preventDefault(); e.stopPropagation(); return;
  }
  if (tvm.open && !e.isTrusted && (k === 'Enter' || k === 'Escape')) return k === 'Enter' ? document.activeElement?.click() : tvm.close(); // stisk předaný z rámce
  if (arrow && (tvm.open || TVD && !inp)) { e.preventDefault(); step2d(k); }
}, true);

/* ---------- aplikace v telefonu ---------- */
const MOBM = matchMedia('(max-width:1000px),(max-aspect-ratio:1/1)'), APPM = matchMedia('(display-mode:standalone)'), isApp = () => APPM.matches || navigator.standalone === true;
function mobQ() { return !TVD && MOBM.matches; }
const IC = { p: '<path d="M4 20V10M10 20V4M16 20v-7M22 20V8"/>', m: '<path d="M9 4 3 6.500v14L9 18l7 3 6-2.500v-14L16 7 9 4v14M16 7v14"/>', v: '<path d="M14 2 5 14h7l-1 9 9-13h-7z"/>', k: '<path d="M3 8c2 0 2 2 4.500 2S10 8 12.500 8s2.500 2 5 2S20 8 22 8M3 15c2 0 2 2 4.500 2s2.500-2 5-2 2.500 2 5 2 2.500-2 4.500-2"/>', w: '<path d="M4 7h17M4 13h17M4 19h17"/>' };
let tab = 'p';
function navR() { $('#nav').innerHTML = [['p', 'Přehled', 'Overview'], ['m', 'Mapa', 'Map'], ['v', 'Výroba', 'Generation'], ['k', 'Kaskáda', 'Cascade'], ['w', 'Více', 'More']].map(([k, a, b]) => `<button data-tab="${k}" aria-pressed="${k === tab}"><svg viewBox="0 0 25 25">${IC[k]}</svg>${L(a, b)}</button>`).join(''); }
$('#nav').onclick = e => { const k = e.target.closest('button')?.dataset.tab; if (!k) return; if (k === 'w') return openM('more', false); if (dlg.open) dlg.close(); tab = k; document.body.dataset.tab = k; navR(); scrollTo(0, 0); size(); render(); };
function damList() {
  const el = $('#kl'); if (!mobQ() || tab !== 'k' || !N?.dams) return; el.innerHTML = DORD.map(id => { const c = N.dams.d[id] || {}, z = VDAMS.find(d => d[0] === id), p = c.h == null ? null : Math.max(0, Math.min(1, (c.h - z[2]) / (z[3] - z[2])));
    return `<button data-d="${id}"><b>${DN[id]}</b><span class="h">${nf(c.h, 2)} m</span><i><u style="width:${(p ?? 0) * 100}%"></u></i><span class="mu">${L('odtok', 'outflow')} ${nf(c.qout, 1)} m³/s</span><span class="mu r">≈ ${nf(damPower(id, N), 1)} MW</span></button>`; }).join('') + `<p class="mu">${L('Pruh ukazuje polohu hladiny v zásobním rozpětí. Výkon je odhad.', 'The bar shows the level within the operating range. Output is an estimate.')}</p>`;
}
$('#kl').onclick = e => { const d = e.target.closest('button')?.dataset.d; if (d) openM('dam:' + d); };
function moreM() {
  const b = (k, n) => `<button data-w="${k}">${n}<span>›</span></button>`;
  shell(L('Více', 'More'), `<div class="mo">${b('ask', t('ask'))}${b('rec', t('rec'))}${b('al', t('al'))}${b('vlt', L('Velký profil kaskády', 'Large cascade profile'))}${b('src', t('srcs'))}${isApp() ? '' : b('app', L('Nainstalovat aplikaci', 'Install the app'))}${b('tv', t('tv'))}${navigator.share ? b('share', L('Poslat odkaz', 'Share link')) : ''}${b('lang', lang === 'cs' ? 'English' : 'Česky')}<a href="https://vit20041.github.io/vltavska-kaskada/">${L('Simulátor Vltavské kaskády', 'Vltava cascade simulator')}<span>›</span></a></div>`);
}
dlg.addEventListener('click', e => { const k = e.target.closest('[data-w]')?.dataset.w; if (!k) return; if (k === 'lang') $('#bLang').click(); else if (k === 'tv') { dlg.close(); tvMenu(); } else if (k === 'share') navigator.share({ title: t('title'), url: TVURL.replace('#tv', '') }).catch(() => { }); else if (k === 'inst') inst(); else openM(k); });
let bip = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); bip = e; if (open === 'app') drawM(); }); addEventListener('appinstalled', () => { bip = null; if (open === 'app') dlg.close(); });
async function inst() { if (!bip) return; const p = bip; bip = null; p.prompt(); await p.userChoice; if (open === 'app') drawM(); }
function appM() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, ol = x => `<ol>${x.map(y => `<li>${y}</li>`).join('')}</ol>`, url = 'vit20041.github.io/vltavska-kaskada/energie-zive.html';
  const A = `<h3>Android (Chrome)</h3>` + ol([L(`Otevři <b>${url}</b>`, `Open <b>${url}</b>`), L('V nabídce ⋮ vyber „Přidat na plochu“ nebo „Nainstalovat aplikaci“', 'In the ⋮ menu choose “Add to Home screen” or “Install app”'), L('Potvrď instalaci', 'Confirm')]), I = `<h3>iPhone, iPad (Safari)</h3>` + ol([L(`Otevři <b>${url}</b> v Safari`, `Open <b>${url}</b> in Safari`), L('Klepni na Sdílet (čtvereček se šipkou nahoru)', 'Tap Share (the square with an arrow)'), L('Vyber „Přidat na plochu“ a potvrď', 'Choose “Add to Home Screen” and confirm')]);
  shell(L('Aplikace do telefonu', 'Phone app'), `<div class="ap">${isApp() ? `<p>${L('Aplikace je nainstalovaná a běží.', 'The app is installed and running.')}</p>` : bip ? `<p><button class="pri" data-w="inst">${L('Nainstalovat', 'Install')}</button></p>` : ''}${ios ? I + A : A + I}<p class="mu">${L('Je zdarma, bez obchodu s aplikacemi, a nové verze si bere sama. Data potřebují internet, bez něj se ukáže poslední uložený stav. Upozornění chodí, jen když aplikace běží.', 'Free, no app store, and it updates itself. Data needs the internet; offline you see the last saved state. Alerts only arrive while the app is running.')}</p></div>`);
}
function say(x, ms = 9000) { const d = document.createElement('div'), T0 = $('#toast'); d.textContent = x; T0.append(d); if (T0.showPopover) { if (T0.matches(':popover-open')) T0.hidePopover(); T0.showPopover(); } setTimeout(() => d.remove(), ms); }
$('#bApp').onclick = () => openM('app', false);

// oznámení: v Androidu jdou jen přes service worker
let swr = null; function notify(x) { try { if (Notification.permission !== 'granted') return; if (swr) swr.showNotification(t('title'), { body: x, icon: 'app/icon-192.png', tag: x.split(':')[0] }); else new Notification(t('title'), { body: x }); } catch { } }
if (location.protocol === 'https:' && location.hostname.endsWith('github.io')) {
  const m = document.createElement('link'); m.rel = 'manifest'; m.href = 'energie-zive.webmanifest'; document.head.append(m);
  navigator.serviceWorker?.register('energie-zive-sw.js', { scope: './energie-zive.html' }).then(r => swr = r).catch(() => { });
}
// televize běží dny: novou verzi stránky si načte sama
async function verChk() { if (!tv || document.fullscreenElement || !/^https/.test(location.protocol)) return; try { const r = await fetch(location.pathname + '?v=' + Date.now(), { cache: 'no-store' }), v = (await r.text()).match(/name="build" content="(\w+)"/)?.[1]; if (v && v !== $('meta[name=build]').content && sessionStorage.getItem('v') !== v) { sessionStorage.setItem('v', v); location.reload(); } } catch { } }
setInterval(verChk, 30 * MIN);

document.body.dataset.tab = tab; navR(); stat(); MOBM.addEventListener('change', () => { size(); render(); }); if (TVD || /^#tv/.test(location.hash)) tvOn(false); else if (N) damList();
