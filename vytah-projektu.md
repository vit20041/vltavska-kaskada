# Simulátor Vltavské kaskády – kompletní výtah projektu (stav 6. 12. 2026)

## O projektu a zadavateli
- Interaktivní webový simulátor Vltavské kaskády (Lipno I → Vrané) s fyzikálním modelem nádrží, dispečinkem podle
  manipulačních řádů (MŘ), detaily vodních děl a soustrojí, povodněmi, historií a živými daty Povodí Vltavy (PVL).
- Zadavatel: Vít. Je puntičkář, chce odborně správně, pečlivě a realisticky (vzhled i funkce). Komunikace česky.
- **Nevymýšlet neověřená technická data** (typy uzávěrů, počty polí, otáčky, úhly lopatek…). Raději relativní hodnoty
  nebo obecný popis a výslovně to říct.
- Po každé úpravě: pečlivě otestovat (regrese + ostré snímky) a rovnou publikovat (git push + artefakt).

## Kde to běží
- **Web (GitHub Pages):** https://vit20041.github.io/vltavska-kaskada/ (repo `vit20041/vltavska-kaskada`, větev `main`).
- **Artefakt simulátoru:** https://claude.ai/artifact/MPvYe3xbBppGATCP8P5dDa (databáze s pravidlem `live`: čtení všichni, zápis vlastník).
- **Offline:** `Vltavska-kaskada-simulator.html` (totožné s `index.html`).
- **Prezentace (1 slide):** https://claude.ai/artifact/UTFHcKJ4eYgjEvLLg4Zbpr
- Lokální složka: `C:\Users\vit20\Downloads\vltavska-kaskada-zdroje` (vlastní git; nadřazený git je celý domovský
  adresář – vždy pracovat v této složce). Na PC je PowerShell 5.1, Edge, draw.io; **není node ani python**.

## Soubory
| Soubor | Obsah |
|---|---|
| `core.js` | Jádro bez DOM: DAMS_DEF, NODES_DEF (přítoky), PVE_DEF, PPS_DEF, PLACES_DEF (obce), třídy Dam/Sim/History, SCENARIOS, loadScenario, addEvent; export `VK`. |
| `ui.html` | CSS + celé UI (profil, KPI, grafy, inspektor, záložky, události, Nastavení, fázování, detail soustrojí, čas, cena). |
| `detail.js` | Řezy děl (buildDetail, buildLipnoDetail, buildPveDetail), přepady (makeSheet/makeSpray), turbíny, scény obcí (placeKit, PLACESCENE). Vkládá se do ui.html mezi značky `/* ===== DETAIL ELEKTRÁRNY` a `/* ===== PRŮVODCE`. |
| `build.ps1` | Sestaví `index.html` + `Vltavska-kaskada-simulator.html` (vloží i live/history.json a live/levels.json). |
| `fetch_pvl.mjs` + `.github/workflows/pvl.yml` | Hodinové stahování dat PVL → `live/pvl.json` (bot commituje každou hodinu). pvl.cz má neúplný řetězec certifikátů → AIA + NODE_EXTRA_CA_CERTS. Sloupce tabulky se čtou podle záhlaví (PVL 27. 11. přidalo sloupec „Účel“). |
| `fetch_pvl.js` | Verze pro prohlížeč (tMs jako SEČ – v létě ověřit SEČ/SELČ). |
| `telemetry.js`, `kontrola.html`, `tools/supabase-kontrola.sql` | Testování s testery (Supabase: URL a veřejný klíč, nikdy service_role; schéma a RLS; kontrolní okno správce). |
| `tools/shot.ps1` | Ostré snímky detailů přes Edge headless (výstup `%TEMP%\vk-shot`). |
| `tools/build_history.ps1`, `tools/build_levels.ps1`, `tools/wayback_download.ps1` | Historie ČHMÚ a hladiny nádrží. |
| `tools/build_schema.ps1` | Schéma podélného profilu → `schema/vltavska-kaskada-profil.drawio/.png/.svg`. |
| `tools/build_slide.ps1` | Slide do prezentace → `project/deck.json`, `deck.css`, `slides/profil.html`. |
| `test.js`, `shot.py`, `build.py` | Starší nástroje pro node/python (tady nepoužitelné). |
| `CLAUDE.md` | Pracovní výtah pro Claude Code (načítá se automaticky). |

## Postup práce
1. Upravit `core.js` / `ui.html` / `detail.js`.
2. Sestavit: `powershell -ExecutionPolicy Bypass -File build.ps1`.
3. Ověřit:
   - Regrese v prohlížeči (`file:///…/index.html`; v JS `__sim`, `VK.loadScenario`, `VK.addEvent`,
     `__vk.{openDetail,openUnit,select,endTour}`; po načtení počkat ~1 s). Scénáře aktualni, prumer, sucho, p2002,
     p2013, qn, o2033, pps + Q20/Q100: **0 h pod stálým nadržením a 0 h pod MZP Vraného**.
   - Ostré snímky: `tools/shot.ps1 -dam <id> -scen <sc> -days <d> [-extra "<js>"] [-post "<js>"] [-vb "<viewBox>"]`.
     Náhled v panelu prohlížeče je na detaily malý.
4. Publikovat: build → `git add` (CLAUDE.md, *.html, *.js) → commit (s Co-Authored-By) → `git pull --rebase`
   (kvůli botovi) → `git push` → republikovat artefakt (publish s jeho url a index.html; při odmítnutí přečíst celou živou verzi).
- PowerShell 5.1: skripty s češtinou ukládat jako **UTF-8 s BOM**; pozor, proměnné nerozlišují velikost písmen ($H = $h).

## Model – podstatné invarianty
- Bilance nádrží; čáry objemů PCHIP z bodů PVL; výkon P = ρ·g·Q·H·η.
- Přeliv Cw·h^1,5 se zatopením; výpusti k·√Δh (ne pod dolní vodu).
- Dispečer podle MŘ (zjednodušeně). **Všechny přechody režimů plynulé (váhy w) – nevracet skokové podmínky.**
- Stálé nadržení má přednost: pásmo hStale + 0,3 m (turbína nejede pod Qmin, bez hystereze); Vrané plynule vzdá MZP
  u stálého nadržení; Kamýk/Štěchovice se dopouštějí jen z přebytku nad MZP; Orlík/Slapy přidávají deficit
  vyrovnávacích nádrží pod sebou /12 h.
- Krok dt automaticky podle rychlosti (dtFor v ui.html, ~40 kroků/s, 1 s … maxDt); rychlost od reálného času po 7 dní/s;
  routeStep má časové zpoždění [t,Q] (dt se smí měnit za běhu); skoky +1 h / +1 den počítají s maxDt.
- Soustrojí (operatePlant): stop → start (Orlík 60 s + rampa 1,4 MW/s ≈ 128 s na plný výkon, Lipno I 120 s;
  roztáčení naprázdno 5 % Qmax) → run → stop + zámek (doba připravenosti, výchozí 600 s). Přidávaný stroj: běžící drží zbytek výkonu.
  Poruchy: x.fault {until,cause,hrs}, náhodné poruchy s četností, `sim.triggerFault(damId,i)`.
- Čerpání: PVE Štěchovice II (turbínový start 90 s, čerpadlový 360 s, přechod přes stop, čerpadlo plný příkon);
  scénář Orlík 2033 s reverzními stroji (čerpadlový start 360 s; když se má čerpat, Orlík nevyrábí).
- Obce (PLACES_DEF): orientační prahy rozlivu/škod podle průtoku nebo hladiny (Týn n. Vlt. i vzdutí Orlíku).

## UI – co kde je
- Profil kaskády (SVG), KPI, grafy, inspektor vpravo, spodní záložky (díla, obce, přítoky, PpS, události,
  Model a export, parametry, Historie).
- **Detail díla** (Enter/dvojklik): řez přelivným polem, uzávěr (zdvižný; Vrané spouštěný; Lipno sklopné klapky),
  přepad jako paprsek s tloušťkou přepadové výšky, provzdušnění, ponoření do dolní vody, vodní skok; výpusti končí na líci.
  Slapy = přelévaná elektrárna. Lipno I: kaverna, šachty, tunel, přeliv do starého koryta. Orlík: přepínač dnes/2033.
  PVE detail Homole ↔ Vrané.
- **Detail soustrojí** `openUnit(damId,i)`: fáze (klid, roztáčení, buzení, fázování, zavodnění, provoz, čerpání, doběh
  s brzdou < 25 %, připravenost, porucha); svislý řez + půdorys rozvaděče (spirála s ubývajícím průřezem, potenciální
  vír za lopatkami, úhel proudu = úhel lopatek 6°–50°, Kaplan s kombinátorem); otáčky v %; trend; ovládání.
  Geometrie, počty a úhly lopatek jsou schematické.
- **Ukázka fázování** (synchronoskop, průběhy napětí, podmínky Δf/ΔU/Δφ, chybné fázování).
- **Detail obce**: vlastní scéna každé obce, voda se šíří od míst rozlivu, mobilní stěny v Praze.
- Události / ukázkový režim; ⚙ Nastavení (klávesa `,`, localStorage `vk-prefs`): reakce na zprávy, kategorie,
  náhodné poruchy, doba připravenosti, motiv, plynulost, úvodní obrazovka, reset.
- **Čas:** snapshot/restore, body návratu, přetáčení po snímcích, časová osa, přechod na datum.
- **Běžné monitory:** blok `@media` pro šířku 1101–1919 px nebo výšku do 1000 px.
- **Cena a účinnost:** `sim.econ`, tvar ceny (24 h), tabulky Q–η na soustrojí (modelové, ne výrobní data);
  `econPlan` jen přesouvá denní objem z MŘ do dražších hodin (min. 5 h provozu, Lipno I 7 h); při povodni, suchu
  a nízkých vyrovnávacích nádržích platí rozvrh MŘ; cena startu se odečítá z výnosů; ruční odchylka díla se rozloží
  na Orlík, Slapy, Lipno I, případně PVE – nikdy proti ochraně hladin.
- **Testování:** záznam jen s odkazem `?t=KOD` a po souhlasu testera.

## Historie a hladiny
- `live/history.json`: ČHMÚ, denní průtoky od 1985, hladiny od ~1990 (aktualizováno do 26. 11. 2026).
- `live/levels.json`: jen doložené dny hladin nádrží (kopie portálu PVL v Internet Archive od 2007, zprávy PVL o suchu,
  `live/nadrze-archiv.csv`). Souvislá 40letá řada není veřejná – **nedopočítávat ani neinterpolovat**.
- Portál má přednost před zprávou; staré stránky mají slepené sloupce („723.8661“ = 723,86 + 61);
  povodeň 2002: tabulka v příloze 3 má v PDF posunuté řádky.

## Data děl (core.js DAMS_DEF; PVL, ČEZ)
| Dílo | ř. km | stálé nadržení | HMP [m n. m.] | max. retenční | objem při HMP [mil. m³] | výkon |
|---|---|---|---|---|---|---|
| Lipno I | 329,5 | 716,10 | 724,90 | 725,60 | 276,3 | 2 × 60 = 120 MW (Francis) |
| Lipno II | 319,1 | 557,60 | 562,70 | 563,35 | 1,66 | 1,5 MW |
| Hněvkovice | 210,4 | 364,60 | 370,10 | – | 21,1 | 2 × 4,8 = 9,6 MW |
| Kořensko | 200,4 | 347,80 | 352,60 | 353,60 | 2,80 | 2 × 1,9 = 3,8 MW |
| Orlík | 144,65 | 329,60 | 349,90 | 353,60 | 623,1 | 4 × 91 = 364 MW |
| Kamýk | 134,7 | 282,10 | 284,60 | – | 13,0 | 4 × 10 = 40 MW |
| Slapy | 91,5 | 246,60 | 270,60 | – | 269,3 | 3 × 48 = 144 MW |
| Štěchovice | 84,4 | 215,80 | 219,40 | – | 10,5 | 2 × 11,25 = 22,5 MW |
| Vrané | 71,3 | 199,10 | 200,10 | – | 11,1 | 2 × 6,94 = 13,88 MW |
| PVE Štěchovice II | – | – | – | – | horní nádrž 0,47 | turbína 45 MW, čerpadlo 50 MW |
| **Celkem** | | | | | **≈ 1 229** | **719,3 MW + PVE 45 MW** |

HMP = horní hladina manipulačního prostoru (u Lipna I, Orlíku a Slap zásobního) = `hZas` v modelu.
Přítoky v modelu: Vltava do Lipna, mezipovodí, Malše, Lužnice, Otava (vč. Blanice), Sázava, Berounka (do Prahy).

## Schéma a slide (5. 12. 2026)
- **Podélný profil** `schema/vltavska-kaskada-profil.*` (A3 na šířku; draw.io/PNG/SVG): kartičky 9 děl (HMP, objem
  s rozpadem, retence, výkon), nádrže jako klíny s vrstvami prostorů, obce, odpadní tunel Lipna I, legenda, měřítko.
  Obě osy zalomené (svisle v měřítku jen 735–695, 570–540, 380–170 m n. m.; vodorovně stažen úsek km 316–232).
- **Slide 16:9** (prezentace výše, náhled `schema/vltavska-kaskada-slide.png`): titulek + souhrn, SVG profil
  s čísly hrází 1–9, tabulka HMP / objem / výkon. Písma Space Grotesk + Inter; navy #14213D, papír #F7F8F5, voda #2E7BD6.
  Export do PowerPointu/PDF v prezentaci přes Sdílet → Export.
- Délky vzdutí: Lipno I ≈ 42 km (zdroj „přes 40 km, k Nové Peci“), Hněvkovice ≈ 16 km; Kořensko až Vrané vzdouvají
  až k hrázi nad sebou (Kamýk ≈ 10 km, Slapy ≈ 43 km, Vrané ≈ 13 km – souhlasí se zdroji). Orlík 68–70 km = vzdutí při
  max. hladině přes zatopený jez Kořensko. **Délka nádrže Lipno II neověřena (schematicky).** Dno údolí schematicky.
- Rozpracováno mimo git (5. 12., není z této práce): `schema/meteo-hydro.*` – „Od mraku k nádrži: jak souvisí počasí
  s vodou v řekách a nádržích“ (HTML, PNG, SVG, slide).

## Ověřené zdroje (pro realismus)
- ČEZ: Slapy – strojovna přímo pod přelivy (přelévaná elektrárna), kapacita přelivů 2400 m³/s.
- Orlík: stávající přeliv + 2 spodní výpusti ≈ 3150 m³/s; nový boční bezpečnostní přeliv (3 pole se segmentovými
  uzávěry, skluz 367 m) – stavba do 2026.
- Typy uzávěrů a počty polí ostatních děl NEOVĚŘENO (veřejně nedohledáno).
- Délky vzdutí: ČEZ (Kamýk), oEnergetice (Vltavská kaskáda 1 a 2), Deník (Orlík), Wikipedia (Slapy), Kudy z nudy (Vrané).

## TODO
1. Kořensko: konzumpční křivka dolní vody (z0 345,6) vs. Hnom 6 m.
2. Český Krumlov 2002 v modelu ~530 m³/s (skutečnost ~800) – podíl mezipovodí 0,45 je hrubý.
3. Prahy obcí jsou orientační – zpřesnit z povodňových plánů.
4. Přesné uspořádání polí/uzávěrů děl, pokud uživatel dodá technické listy ČEZ/PVL.
5. Délka nádrže Lipno II a skutečné dno údolí do schématu (podélné profily PVL).
6. Fetch PVL v létě: ověřit SEČ/SELČ.
