# Simulátor Vltavské kaskády – výtah pro Claude (stav 19. 11. 2026)

Zadavatel: Vít – puntičkář, chce odborně správně, pečlivě a realisticky (vzhled i funkce). Komunikace česky.
Nevymýšlet neověřená technická data (typy uzávěrů, počty polí, ot/min, úhly) – raději relativní hodnoty / obecný popis a říct to.
Po dokončení úpravy: pečlivě otestovat (regrese + ostré snímky) a rovnou publikovat (git push + artefakt) – uživatel to tak chce.

## Kde to běží
- GitHub Pages: https://vit20041.github.io/vltavska-kaskada/ (repo vit20041/vltavska-kaskada, větev main, vlastní git v této složce;
  pozor: nadřazený git je celý domovský adresář – vždy pracovat v této složce).
- Artefakt: https://claude.ai/artifact/MPvYe3xbBppGATCP8P5dDa (capability db, pravidlo `live`: read view / write owner).
  Republikace: Artifact publish s `url` výše a file_path index.html (při refusalu je nutné přečíst celou živou verzi).
- Offline: `Vltavska-kaskada-simulator.html` (= index.html).

## Postup práce
1. Upravit `core.js` (jádro, bez DOM) / `ui.html` (UI) / `detail.js` (řezy děl, obce – vkládá se do ui.html mezi značky
   `/* ===== DETAIL ELEKTRÁRNY` a `/* ===== PRŮVODCE`).
2. Sestavit: `powershell -ExecutionPolicy Bypass -File build.ps1` → index.html + Vltavska-kaskada-simulator.html.
3. Ověřit: (a) regrese v prohlížeči (Claude Browser → `file:///…/index.html`, v JS `__sim`, `VK.loadScenario`, `VK.addEvent`,
   `__vk.{openDetail,openUnit,select,endTour}`; počkat ~1 s po načtení): pro scénáře aktualni, prumer, sucho, p2002, p2013, qn,
   o2033, pps + Q20/Q100 kontrolovat 0 h pod stálým nadržením a 0 h pod MZP Vraného;
   (b) ostré snímky: `tools/shot.ps1 -dam <id> -scen <sc> -days <d> [-extra "<js před detailem>"] [-post "<js po>"] [-vb "<viewBox>"]`
   (Edge headless, výstup do %TEMP%\vk-shot, číst přes Read). Náhled v panelu prohlížeče je malý – na detaily nestačí.
4. Publikovat: build → `git add` (CLAUDE.md, *.html, *.js) → commit (s Co-Authored-By) → `git pull --rebase` (bot commituje
   live/pvl.json každou hodinu) → `git push` → republikovat artefakt.

## Soubory
- core.js: DAMS_DEF, NODES_DEF, PVE_DEF, PPS_DEF, PLACES_DEF, class Dam/Sim/History, SCENARIOS, loadScenario, addEvent; export VK.
- ui.html: CSS + UI (profil, KPI, grafy, inspektor, záložky, události/ukázkový režim, Nastavení, fázování, detail soustrojí).
- detail.js: řezy děl (buildDetail, buildLipnoDetail, buildPveDetail), přepady (makeSheet/makeSpray), turbíny (drawTurbine,
  drawTurbineInset), obce (placeKit, PLACESCENE).
- fetch_pvl.mjs + .github/workflows/pvl.yml: hodinová data PVL → live/pvl.json (pvl.cz má neúplný řetězec certifikátů →
  AIA + NODE_EXTRA_CA_CERTS). fetch_pvl.js: verze pro prohlížeč (tMs jako SEČ – v létě ověřit SEČ/SELČ).
- tools/shot.ps1: ostré snímky detailů. test.js / shot.py / build.py: starší nástroje pro node/python (na tomto PC není node ani python).

## Model – podstatné invarianty
- Bilance nádrží; čáry objemů PCHIP z bodů PVL; P = ρgQHη. Přeliv Cw·h^1.5 se zatopením, výpusti k·√Δh (nelze pod dolní vodu).
- Dispečer dle MŘ (zjednodušeně). VŠECHNY přechody režimů plynulé (váhy w) – nevracet skokové podmínky.
- Stálé nadržení má přednost: pásmo hStale+0,3 m (turbína nejede pod Qmin, bez hystereze), Vrané plynule vzdá MZP u stálého
  nadržení; Kamýk/Štěchovice se dopouštějí jen z přebytku nad MZP; Orlík/Slapy přidávají deficit vyrovnávacích nádrží pod sebou /12 h.
- Krok dt automaticky podle rychlosti (dtFor v ui.html: ~40 kroků/s, 1 s … maxDt); rychlost od reálného času po 7 dní/s;
  routeStep má časové zpoždění [t,Q] (dt se smí měnit za běhu); skoky +1 h/den počítají s maxDt.
- Soustrojí (core operatePlant): x.state stop → start (u.tStart; Orlík 60 s + ramp 1,4 MW/s ≈ 128 s, Lipno I 120 s;
  roztáčení naprázdno 5 % Qmax) → run → stop + x.lock (glob.unitReady, výchozí 600 s). Přidávaný stroj: běžící drží zbytek výkonu.
  Poruchy: x.fault {until,cause,hrs}, glob.faults/faultRate, sim.triggerFault(damId,i); událost `<dam>fault<i>`.
- Čerpání: PVE `sim.pve.u` (turbínový start 90 s, čerpadlový 360 s, přechod přes stop, čerpadlo plný příkon);
  Orlík 2033 reverzní stroje (x.rev): x.dir='pump', čerpadlový start 360 s v orlikPumpStep, x.Pp/x.Qp/x.PpMax pro detail;
  stroj s x.dir='pump' operatePlant přeskakuje; při opump.want>0 Orlík nevyrábí (aby šlo zastavit a přepnout).
- Obce: PLACES_DEF – orientační prahy rozlivu/škod (průtok nebo hladina; Týn i vzdutí Orlíku).

## UI – co kde je
- Profil (SVG), KPI, grafy, inspektor vpravo, spodní záložky (díla, obce, přítoky, PpS, události, Model a export, parametry).
- Detail díla (Enter/dvojklik): řez PŘELIVNÝM POLEM (těleso po přelivnou hranu, pilíř+most za řezem čárkovaně), uzávěr
  (zdvižný – vyjede jen nad hladinu; Vrané spouštěný; Lipno sklopné klapky), přepad = paprsek s tloušťkou přepadové výšky,
  provzdušnění, ponoření do dolní vody, vodní skok/tříšť; zatopený přepad vodorovně; výpusti končí na líci.
  Slapy = přelévaná elektrárna (face.pts: líc → střecha strojovny → odskok). Lipno I: kaverna, šachty, tunel, přeliv do
  starého koryta (dref.spillTail). Orlík: přepínač dnes/2033 (#dO33). PVE detail Homole ↔ Vrané.
- Detail soustrojí `openUnit(damId,i)` (klik na stroj v řezu, dvojklik na kartičku TG, PVE tlačítko): unitPhase (klid,
  roztáčení, buzení, fázování, zavodnění, provoz, čerpání, doběh s brzdou <25 %, připravenost, porucha); svislý řez +
  půdorys rozvaděče `drawPlan` (voda ve spirále proti směru hodin, vtok zespodu vpravo; rozváděcí lopatky po proudu:
  úhel k tečně 6° … 50°, náběžná hrana proti proudu; Kaplan: lopatky kola přes kombinátor β = f(otevření, spád));
  otáčky v % jmenovitých (v provozu = f sítě/50); trend; ovládání (najet/čerpat/odstavit/automatika/revize/porucha).
- Ukázka fázování `openSync` (synchronoskop, průběhy napětí, podmínky Δf/ΔU/Δφ, chybné fázování).
- Detail obce: placeKit + PLACESCENE (vlastní scéna každé obce, voda se šíří od seeds, mobilní stěny v Praze).
- Události/ukázkový režim; ⚙ Nastavení (klávesa `,`, localStorage vk-prefs): Zastavit/Jen upozornit/Vypnuto, kategorie,
  náhodné poruchy + četnost, doba připravenosti, motiv, plynulost, úvodní obrazovka, reset.

## Čas, rozvržení, testování (21. 11. 2026)
- Posun času: `sim.snapshot()/restore()` (core), body návratu TS v ui.html (nedávné husté, starší prořeďované), přetáčení po snímcích
  (`advance`/`jobStep`, zastavující zpráva ho jen podrží), `seekTo`, časová osa `#tlTrack`, přechod na datum přes hodiny.
- Běžné monitory: blok `@media` „běžné monitory“ (šířka 1101–1919 px nebo výška do 1000 px): profil a řízení díla na jedné obrazovce.
- Testování: záznam běží JEN s odkazem `?t=KOD` a po souhlasu testera (`recInit/recStart` v ui.html). `telemetry.js` = URL a veřejný
  klíč Supabase (nikdy service_role). `tools/supabase-kontrola.sql` = schéma a RLS. `kontrola.html` = kontrolní okno pro správce.

## Cena a účinnost (21. 11. 2026)
- `sim.econ {on, balance}`, `priceShape` (24 h), `etaTabs` (vlastní tabulky Q–η na soustrojí): předvolby v localStorage `vk-econ`, návrat v čase je nemění.
  Výchozí křivky jsou modelové, ne výrobní data.
- `econPlan`: denní objem z MŘ se nemění, jen se přesouvá do hodin s nejvyšší hodnotou (cena × účinnost). Min. 5 h provozu (Lipno I 7 h), ranní i večerní okno,
  stálý základ mimo špičky, když se objem do špiček nevejde. `econHold`: při povodni, doznívání, suchu a nízkých vyrovnávacích nádržích platí rozvrh MŘ.
- Starty: `planCap` (stroj v době připravenosti se v plánu počítá, jinak se stroje střídají v cyklu), hystereze čerpání Orlík 2033 (`opump.on/block`),
  `econMerge` + `econ.startCost` (orientační Kč/start, odečítá se ve výnosech). Dílo s točivou zálohou PpS jede podle rozvrhu MŘ.
- `balanceStep`: odchylka ručního díla od jeho automatického plánu (`Pref`) se rozloží na Orlík, Slapy, Lipno I, případně PVE; nikdy proti ochraně hladin.

## Historie a hladiny nádrží (21. 11. 2026)
- Záložka Historie: `live/history.json` (ČHMÚ, denní Q od 1985, H od ~1990, `tools/build_history.ps1`) a `live/levels.json` (`tools/build_levels.ps1`); build.ps1 je vkládá do HTML.
- Souvislá 40letá řada hladin nádrží NENÍ veřejná. levels.json = jen doložené dny: kopie portálu PVL v Internet Archive (`tools/wayback_download.ps1`, od 2007), zprávy PVL o suchu, `live/nadrze-archiv.csv` (plní workflow). Nedopočítávat ani neinterpolovat.
- Přednost má portál před zprávou (datum vydání nemusí být dnem měření); staré stránky mají slepené sloupce („723.8661“ = 723,86 + 61). Povodeň 2002: tabulka v příloze 3 má v PDF posunuté řádky.

## Detail soustrojí – proudění (21. 11. 2026)
- `drawPlan`/`drawSection` (ui.html) kreslí na plátna `#uvPlan`, `#uvSec` nad SVG. Půdorys: spirála s lineárně ubývajícím průřezem (kontinuita),
  za rozváděcími lopatkami potenciální vír (Vr, Vu ~ 1/r); úhel proudu = úhel lopatek; čerpání = obrácený směr po stejných proudnicích.
- Geometrie, počty a úhly lopatek jsou schematické. Voda stojí ve spirále i při zavřených lopatkách; suché je kolo jen při revizi a čerpadlovém rozběhu.

## Ověřené zdroje (pro realismus)
- ČEZ: Slapy – strojovna přímo pod přelivy (přelévaná elektrárna), kapacita přelivů 2400 m³/s.
- Orlík: stávající přeliv + 2 spodní výpusti ≈ 3150 m³/s; nový boční bezpečnostní přeliv (3 pole se segmentovými uzávěry,
  skluz 367 m) – stavba do 2026.
- Typy uzávěrů a počty polí ostatních děl NEOVĚŘENO (veřejně nedohledáno).

## TODO
1. Kořensko: konzumpční křivka dolní vody (z0 345,6) vs. Hnom 6 m.
2. Krumlov 2002 v modelu ~530 m³/s (skutečnost ~800) – podíl mezipovodí 0,45 je hrubý.
3. Prahy obcí orientační – zpřesnit z povodňových plánů.
4. Přesné uspořádání polí/uzávěrů děl, pokud uživatel dodá technické listy ČEZ/PVL.

## Soustava živě – `energie-zive.html` (1. 1. 2027)
- Samostatný přehled české elektrizační soustavy + Vltavy: jeden HTML soubor, jde poslat a otevřít odkudkoli (data si tahá z internetu).
  Web: https://vit20041.github.io/vltavska-kaskada/energie-zive.html. Zdroj `grid/src/{page.html,app.js,ask.js,vltava.js,geo.js}`, sestavení `grid/build.ps1`.
- Data: `grid/collect.mjs` + `.github/workflows/grid.yml` běží nepřetržitě (5,5 h běh, pak spustí další; cron je pojistka) a každou minutu
  přepíše větev `data`: `m/<epochová minuta>.json` (obchází 5min mezipaměť raw.githubusercontent.com), `now.json`, `hist.json` (7 dní).
  Po změně `grid/*.mjs` je nutné zrušit běžící úlohu, jinak nová verze čeká ve frontě.
- Zdroje: ČEPS (CepsData.asmx, kladný tok = dovoz), OTE, ČNB, ČHMÚ, Open-Meteo, PVL (přes fetch_pvl.mjs). Odstávky ENTSO-E (`grid/entsoe.mjs`) se zapnou
  až s tajným klíčem repozitáře `ENTSOE_TOKEN`; proti ostrému API zatím neověřeno.
- Výkon děl kaskády na stránce je ODHAD z odtoku a spádu (`damPower` ve vltava.js, parametry z core.js). Emise CO₂ = ČEPS, ceny sousedů = SMARD.de (CC BY 4.0, Slovensko tam není).
  Přehrávání 24 h: proměnná `RT` v app.js (minuta záznamu, null = živě). Vrstvy mapy `LAY`, bloky hranic `placeCards`. Velký profil kaskády `grid/src/profil.js` (geometrie jako schema/vltavska-kaskada-profil),
  náhledy elektráren `grid/src/rez.js` (kresby a DAMS_DEF vkládá build přímo z detail.js, core.js a ui.html – po jejich změně sestavit i grid/build.ps1),
  zvětšení dlaždic `maxTile`, stav poslední aktualizace `UP`/`upd`.
- Toky jsou jen za celé hranice a výroba jen za typy zdrojů; jednotlivá vedení a elektrárny v reálném čase veřejné nejsou – nedopočítávat.
- Přítok nádrží z PVL je denní hodnota (mění se jednou ráno, zřejmě bilance předchozího dne), odtok je okamžitý. Čerpání přečerpávacích = ČEPS Load value1 − value2
  (řada `pump`), jen součet za ČR; chod jednotlivých PVE ani hladina Homole veřejné nejsou. Okno Štěchovice II = `openM('pve')`, `renderPve`. Přímé odkazy na zdroje: `srcU` v app.js.
- Televize a telefon (`grid/src/tv.js`, 2. 1. 2027): `energie-zive.html#tv` nebo krátce `/tv` (`tv.html`). Obrazovky `TVS`, předvolby `TVP` (střídání / stálá, výběr, délka, okraj), ovladač = šipky, OK, zpět.
  `tv.html` je obálka: rámec 1920 px zmenšený na viditelnou plochu (Google TV hlásí 960×540), energie-zive.html na televizi na ni přesměruje; posílaný soubor si ji vyrobí sám.
  TV Bro má virtuální kurzor a šipky stránce nepředává: vše musí jít i klepnutím (kamkoli = nabídka, lišta vpravo dole). Android bez dotyku = televize. Telefon = `<style id="mob">`, spodní lišta `#nav`, `body[data-tab]`.
  Aplikace = PWA (`energie-zive.webmanifest`, `energie-zive-sw.js`, `app/`), registruje se jen na github.io; posílaný soubor běží bez ní. tv.js se načítá až po app.js, při startu z app.js nevolat jeho funkce.
