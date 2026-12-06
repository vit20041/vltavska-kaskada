# Výtah: schéma a slide Vltavské kaskády (stav 6. 12. 2026)

Zadavatel: Vít, chce odborně správné, pečlivé a realistické výstupy. Komunikace česky.
Nevymýšlet neověřená technická data. Co nejde doložit, kreslit schematicky a výslovně to napsat.

## Co vzniklo
1. **Podélný profil kaskády** (draw.io + PNG + SVG), A3 na šířku 2480 × 1754 px.
   - Soubory: `schema/vltavska-kaskada-profil.drawio|.png|.svg`, generátor `tools/build_schema.ps1`
     (PowerShell 5.1, soubor musí být UTF-8 s BOM; PNG/SVG exportuje `C:\Program Files\draw.io\draw.io.exe -x -f png|svg`).
   - Obsah: 9 děl (Lipno I, Lipno II, Hněvkovice, Kořensko, Orlík, Kamýk, Slapy, Štěchovice, Vrané).
     Ke každému kartička: HMP, objem při HMP (rozpad na stálé nadržení / manipulační prostor),
     retenční prostor nad HMP, výkon (n × Pmax), u Štěchovic + PVE Štěchovice II 45 MW.
   - Nádrž = klín od hráze ke konci vzdutí, vrstvy: stálé nadržení / manipulační (zásobní) prostor do HMP /
     ovladatelný retenční prostor nad HMP. Dno údolí schematicky (přímky mezi patami hrází).
   - Obě osy jsou **zalomené**: svisle se v měřítku kreslí jen pásma 735–695, 570–540 a 380–170 m n. m.
     (`$bands`, mezery `$G`), vodorovně je stažený volný úsek Vltavy km 316–232 (`$xbands`, `$GX`).
     Převýšení je asi 400 : 1 a platí mimo zalomení.
   - Obce na ose km: Frymburk, Vyšší Brod, Č. Krumlov, Č. Budějovice (Malše), Týn n. Vlt. (Lužnice),
     Zvíkov (Otava), Davle (Sázava), Praha-Zbraslav, Praha.
2. **Jeden slide 16:9 do prezentace** (artefakt typu Slides): https://claude.ai/artifact/UTFHcKJ4eYgjEvLLg4Zbpr
   - Generátor `tools/build_slide.ps1 -root <složka>` → `project/deck.json`, `project/deck.css`,
     `project/slides/profil.html` (+ `preview.png` přes Edge headless). Nahrává se přes publish_files (mode patch).
   - Rozložení: titulek a souhrn (1 229 mil. m³ při HMP, 719 MW + PVE 45 MW), inline SVG profilu
     (hráze číslované 1–9, legenda, měřítko 25 km), pod ním tabulka 9 sloupců × řádky HMP / objem / výkon.
     Písma Space Grotesk + Inter, paleta: navy #14213D, papír #F7F8F5, voda #2E7BD6.

## Data (z core.js DAMS_DEF, data PVL a ČEZ)
| Dílo | ř. km | HMP [m n. m.] | objem při HMP [mil. m³] | stálé nadržení | retenční do | výkon |
|---|---|---|---|---|---|---|
| Lipno I | 329,5 | 724,90 | 276,3 | 23,4 (716,10) | 725,60 (309,5) | 2 × 60 = 120 MW |
| Lipno II | 319,1 | 562,70 | 1,66 | 0,22 | 563,35 (1,96) | 1 × 1,5 MW |
| Hněvkovice | 210,4 | 370,10 | 21,1 | 8,94 | – | 2 × 4,8 = 9,6 MW |
| Kořensko | 200,4 | 352,60 | 2,80 | 1,07 | 353,60 (3,25) | 2 × 1,9 = 3,8 MW |
| Orlík | 144,65 | 349,90 | 623,1 | 280,0 (329,60) | 353,60 (716,5) | 4 × 91 = 364 MW |
| Kamýk | 134,7 | 284,60 | 13,0 | 8,32 | – | 4 × 10 = 40 MW |
| Slapy | 91,5 | 270,60 | 269,3 | 68,8 (246,60) | – | 3 × 48 = 144 MW |
| Štěchovice | 84,4 | 219,40 | 10,5 | 6,24 | – | 2 × 11,25 = 22,5 MW + PVE 45 MW |
| Vrané | 71,3 | 200,10 | 11,1 | 8,58 | – | 2 × 6,94 = 13,88 MW |
| **Celkem** | | | **≈ 1 229** | | | **719,3 MW + PVE 45 MW** |

HMP = horní hladina manipulačního prostoru (u Lipna I, Orlíku a Slap se jí říká zásobní prostor) = `hZas` v modelu.

## Délky vzdutí (ověřené / odvozené)
- Lipno I ≈ 42 km (zdroj: „přes 40 km, k Nové Peci“). Hněvkovice ≈ 16 km (délka nádrže).
- Kořensko → Hněvkovice, Orlík → Kořensko, Kamýk → Orlík (≈ 10 km, sedí se zdrojem),
  Slapy → Kamýk (≈ 43 km, zdroje 43–44 km), Štěchovice → Slapy, Vrané → Štěchovice (≈ 13 km, zdroj 12 km).
  Při HMP sahá vzdutí až k hrázi nad sebou: odpovídá dolním vodám v modelu.
- Orlík: zdroje uvádějí vzdutí 68–70 km. Podle km modelu je to víc než ke Kořensku (55,75 km),
  takže se to bere jako vzdutí při max. hladině přes zatopený jez Kořensko.
- **Lipno II: délka nádrže neověřena**, kreslí se schematicky (~1,5 km).
- Lipno I → Lipno II: voda z elektrárny jde odpadním tunelem (délka tunelu se neuvádí, neověřeno).

## Zdroje
ČEZ Kamýk (cez.cz), oEnergetice Vltavská kaskáda 1 a 2, Deník (Orlík), Wikipedia Slapy Reservoir,
Seznam Zprávy (největší přehrady), Kudy z nudy (Vrané), ČEZ virtuální prohlídka Lipno.

## Repo a publikace
- GitHub vit20041/vltavska-kaskada, větev main. Commity: eef29e8 (schéma), 5666102 (zalomená vodorovná osa),
  f5b10ca (generátor slidu). Před pushem vždy `git pull --rebase` (bot každou hodinu commituje live/pvl.json).
- Simulátor (index.html, core.js, ui.html) se těmito úpravami nezměnil.

## Možné další kroky
- Zpřesnit délku nádrže Lipno II a dno údolí, pokud budou k dispozici podélné profily PVL.
- Případně další slidy (průtoky, ovládání MŘ) ve stejném stylu do téže prezentace.
