# Jeden slide „Vltavská kaskáda“ pro artefakt typu Slides: project/deck.json, project/deck.css, project/slides/profil.html
# Použití: powershell -ExecutionPolicy Bypass -File tools\build_slide.ps1 -root <složka>
param([string]$root = (Join-Path $env:TEMP 'vk-slide'))
$ErrorActionPreference = 'Stop'
$IC = [Globalization.CultureInfo]::InvariantCulture
$CS = [Globalization.CultureInfo]::GetCultureInfo('cs-CZ')
function N([double]$v) { [Math]::Round($v, 1).ToString('0.#', $IC) }
function F([double]$v, [int]$d) { $v.ToString("N$d", $CS).Replace([char]0xA0, ' ') }
function G([double]$v) { $v.ToString('#,##0.#', $CS).Replace([char]0xA0, ' ') }

# ---- data (core.js DAMS_DEF) ----
$dams = @(
 @{n='Lipno I';km=329.5;st=716.10;z=724.90;r=725.60;cr=728.62;Vz=276.345;u=2;P=60;b0=705.6;bd=703.5;L=42;w=10},
 @{n='Lipno II';km=319.1;st=557.60;z=562.70;r=563.35;cr=564.11;Vz=1.664;u=1;P=1.5;b0=553.1;bd=547.6;L=1.5;w=6},
 @{n='Hněvkovice';km=210.4;st=364.60;z=370.10;r=370.10;cr=372.60;Vz=21.09;u=2;P=4.8;b0=352.0;bd=347.0;L=16;w=7},
 @{n='Kořensko';km=200.4;st=347.80;z=352.60;r=353.60;cr=354.50;Vz=2.80;u=2;P=1.9;b0=343.5;bd=343.6;up=2;w=6},
 @{n='Orlík';km=144.65;st=329.60;z=349.90;r=353.60;cr=354.60;Vz=623.08;u=4;P=91;b0=284.0;bd=279.5;up=3;w=11},
 @{n='Kamýk';km=134.7;st=282.10;z=284.60;r=284.60;cr=287.10;Vz=12.97;u=4;P=10;b0=266.0;bd=263.5;up=4;w=7},
 @{n='Slapy';km=91.5;st=246.60;z=270.60;r=270.60;cr=279.20;Vz=269.3;u=3;P=48;b0=213.0;bd=211.5;up=5;w=10},
 @{n='Štěchovice';km=84.4;st=215.80;z=219.40;r=219.40;cr=220.80;Vz=10.45;u=2;P=11.25;b0=200.0;bd=195.5;up=6;w=7},
 @{n='Vrané';km=71.3;st=199.10;z=200.10;r=200.10;cr=203.60;Vz=11.10;u=2;P=6.94;b0=185.0;bd=188.2;up=7;w=7}
)
foreach ($d in $dams) {
  if ($null -ne $d.up) { $u = $dams[$d.up]; $d.k1 = $u.km - 0.1; $d.b1 = $u.bd }
  else { $d.k1 = $d.km + $d.L * ($d.r - $d.b0) / ($d.z - $d.b0); $d.b1 = $d.r }
}

# ---- měřítko (obě osy zalomené jako ve schématu) ----
$SW = 1664; $SH = 496; $x0 = 92; $x1 = 1652; $y0 = 46; $y1 = 460; $G = 18; $GX = 46
$bands = @(@(735, 695), @(570, 540), @(380, 172)); $xbands = @(@(378, 316), @(232, 56))
$kx = (($x1 - $x0) - $GX) / (($xbands | % { $_[0] - $_[1] } | Measure-Object -Sum).Sum)
$ky = (($y1 - $y0) - 2 * $G) / (($bands | % { $_[0] - $_[1] } | Measure-Object -Sum).Sum)
function Seg($v, $bs, $s, $gap, $start) {
  $p = $start; $prev = $null
  foreach ($b in $bs) {
    if ($null -ne $prev) { if ($v -ge $b[0]) { return $p + ($prev - $v) / ($prev - $b[0]) * $gap }; $p += $gap }
    if ($v -ge $b[1]) { return $p + ($b[0] - $v) * $s }
    $p += ($b[0] - $b[1]) * $s; $prev = $b[1]
  }
  $p + ($bs[-1][1] - $v) * $s
}
function X([double]$km) { Seg $km $xbands $kx $GX $x0 }
function Y([double]$h) { Seg $h $bands $ky $G $y0 }
function P($pts) { ($pts | % { "$(N $_[0]),$(N $_[1])" }) -join ' ' }
function KP($k, $h) { , @((X $k), (Y $h)) }

$s = New-Object Text.StringBuilder
function A([string]$t) { [void]$s.Append($t) }
A "<svg viewBox=""0 0 $SW $SH"" width=""$SW"" height=""$SH"" xmlns=""http://www.w3.org/2000/svg"" aria-label=""Podélný profil Vltavské kaskády od Lipna po Vrané: devět nádrží za sebou, Orlík a Slapy nejhlubší, Lipno nejvýš."" class=""prof"" font-family=""Inter, Arial, sans-serif"">"
A '<defs><linearGradient id="ea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAE1CF"/><stop offset="1" stop-color="#D3C3A3"/></linearGradient></defs>'
# zalomení svislé osy
for ($q = 0; $q -lt 2; $q++) {
  $ya = Y $bands[$q][1]; $yb = Y $bands[$q + 1][0]; $ym = ($ya + $yb) / 2
  A "<path d=""M$x0,$(N $ya)H$(N ((X 232)+30)) M$x0,$(N $yb)H$(N ((X 232)+30))"" stroke=""#C9CFD8"" stroke-width=""1.5"" stroke-dasharray=""8 6"" fill=""none""/>"
  A "<path d=""M$($x0-22),$(N ($ym-9)) l18,6 l-18,6 l18,6"" stroke=""#5A6577"" stroke-width=""2.5"" fill=""none""/>"
}
# zalomení vodorovné osy
$xa = X 316; $xb = X 232; $xm = ($xa + $xb) / 2
A "<path d=""M$(N $xa),$y0 V$y1 M$(N $xb),$y0 V$y1"" stroke=""#C9CFD8"" stroke-width=""1.5"" stroke-dasharray=""8 6"" fill=""none""/>"
# terén
$bed = @((KP 378 (705.6 + (378 - 329.5) * (19.3 / 42))), (KP 329.5 705.6), (KP 329.3 703.5), (KP $dams[1].k1 563.35), (KP 319.1 553.1), (KP 318.9 547.6),
  (KP 226.4 370.1), (KP 210.4 352.0), (KP 210.3 347.0), (KP 200.4 343.5), (KP 200.3 343.6), (KP 144.65 284.0), (KP 144.55 279.5), (KP 134.7 266.0),
  (KP 134.6 263.5), (KP 91.5 213.0), (KP 91.4 211.5), (KP 84.4 200.0), (KP 84.3 195.5), (KP 71.3 185.0), (KP 71.2 188.2), (KP 56 185.2))
A "<polygon points=""$(P ($bed + @(@($x1, $y1), @($x0, $y1))))"" fill=""url(#ea)""/>"
A "<polyline points=""$(P $bed)"" fill=""none"" stroke=""#98835F"" stroke-width=""2""/>"
# volné úseky řeky
$riv = @(@(@(378, 727.9), @($dams[0].k1, 725.6)), @(@(329.3, 703.5), @($dams[1].k1, 563.35)), @(@(318.9, 547.6), @(226.4, 370.1)), @(@(71.2, 188.2), @(56, 185.2)))
foreach ($r in $riv) { A "<polyline points=""$(P @((KP $r[0][0] ($r[0][1]+1.5)), (KP $r[1][0] ($r[1][1]+1.5))))"" fill=""none"" stroke=""#2468C4"" stroke-width=""3""/>" }
# nádrže
function Layer($d, [double]$lo, [double]$hi, [string]$attr) {
  if ($hi -le $lo) { return }
  $kb = { param($h) if ($h -ge $d.b1) { $d.k1 } else { $d.km + ($h - $d.b0) / ($d.b1 - $d.b0) * ($d.k1 - $d.km) } }
  $p = @((KP $d.km $hi), (KP (& $kb $hi) $hi))
  if ($hi -gt $d.b1) { $p += , (KP $d.k1 ([Math]::Max($lo, $d.b1))) }
  if ($lo -lt $d.b1) { $p += , (KP (& $kb $lo) $lo) }
  $p += , (KP $d.km $lo)
  A "<polygon points=""$(P $p)"" $attr/>"
}
foreach ($d in $dams) {
  Layer $d $d.b0 $d.st 'fill="#8FB0D6"'
  Layer $d $d.st $d.z 'fill="#2E7BD6"'
  Layer $d $d.z $d.r 'fill="#F6C3A0" stroke="#E0703F" stroke-width="1" stroke-dasharray="3 3"'
}
# hráze a čísla
$i = 0
foreach ($d in $dams) {
  $i++; $xc = X $d.km; $yt = Y $d.cr; $yb = Y ([Math]::Min($d.b0, $d.bd) - 1)
  A "<polygon points=""$(P @(@(($xc-$d.w*0.25),$yt), @(($xc+$d.w*0.15),$yt), @(($xc+$d.w*0.5),$yb), @(($xc-$d.w*0.5),$yb)))"" fill=""#9AA3B0"" stroke=""#4E5764""/>"
  $cy = $yt - 30
  A "<line x1=""$(N $xc)"" y1=""$(N ($cy+16))"" x2=""$(N $xc)"" y2=""$(N $yt)"" stroke=""#14213D"" stroke-width=""1.5""/>"
  A "<circle cx=""$(N $xc)"" cy=""$(N $cy)"" r=""16"" fill=""#14213D""/><text x=""$(N $xc)"" y=""$(N ($cy+8))"" text-anchor=""middle"" font-size=""22"" font-weight=""700"" fill=""#F7F8F5"">$i</text>"
}
# osa výšek
foreach ($h in @(200, 250, 300, 350, 550, 725)) { A "<text x=""$($x0-30)"" y=""$(N ((Y $h)+8))"" text-anchor=""end"" font-size=""22"" fill=""#6B7688"">$h</text>" }
A "<text x=""0"" y=""20"" font-size=""22"" fill=""#6B7688"">m n. m.</text>"
# osa km
A "<path d=""M$x0,$y1 H$x1"" stroke=""#8A94A3"" stroke-width=""1.5""/>"
foreach ($k in @(350, 325, 225, 200, 175, 150, 125, 100, 75)) {
  $xk = X $k; A "<path d=""M$(N $xk),$y1 v8"" stroke=""#8A94A3"" stroke-width=""1.5""/><text x=""$(N $xk)"" y=""$($y1+32)"" text-anchor=""middle"" font-size=""22"" fill=""#6B7688"">$k</text>"
}
A "<path d=""M$(N ($xm-11)),$($y1+10) l7,-20 l7,20 l7,-20"" stroke=""#5A6577"" stroke-width=""2.5"" fill=""none""/>"
A "<text x=""$x0"" y=""$($y1+32)"" font-size=""22"" fill=""#6B7688"">ř. km</text>"
A "<text x=""$x1"" y=""$($y1+32)"" text-anchor=""end"" font-size=""22"" font-weight=""600"" fill=""#14213D"">Praha →</text>"
# legenda
$lx = 1170; $ly = 24
$leg = @(@('#8FB0D6', '', 'stálé nadržení'), @('#2E7BD6', '', 'manipulační prostor do HMP'), @('#F6C3A0', ' stroke="#E0703F" stroke-dasharray="3 3"', 'retenční prostor nad HMP'))
foreach ($l in $leg) { A "<rect x=""$lx"" y=""$ly"" width=""34"" height=""22"" rx=""3"" fill=""$($l[0])""$($l[1])/><text x=""$($lx+46)"" y=""$($ly+19)"" font-size=""24"" fill=""#3D4757"">$($l[2])</text>"; $ly += 36 }
# měřítko 25 km
$sx = 1170; $sy = 154
A "<path d=""M$sx,$sy h$(N (25*$kx))"" stroke=""#14213D"" stroke-width=""3""/><text x=""$($sx + 25*$kx + 12)"" y=""$($sy+8)"" font-size=""22"" fill=""#3D4757"">25 km · výšky ×$([Math]::Round($ky/($kx/1000)/10)*10)</text>"
A '</svg>'
$svg = $s.ToString()

# ---- tabulka ----
$th = ($dams | % -Begin { $j = 0 } -Process { $j++; "<th><span class=""no"">$j</span>$($_.n)</th>" }) -join ''
$rH = ($dams | % { "<td>$(F $_.z 2)</td>" }) -join ''
$rV = ($dams | % { "<td>$(if ($_.Vz -lt 10) { F $_.Vz 2 } else { F $_.Vz 1 })</td>" }) -join ''
$rP = ($dams | % { $p = $_.u * $_.P; $t = G $p; if ($_.n -eq 'Štěchovice') { $t += '<sup>*</sup>' }; "<td>$t</td>" }) -join ''
$sumV = ($dams | % { $_.Vz } | Measure-Object -Sum).Sum; $sumP = ($dams | % { $_.u * $_.P } | Measure-Object -Sum).Sum

$slide = @"
<section id="profil" class="prof-slide">
<div class="top">
<div>
<p class="eyebrow">Podélný profil · od Lipna po Vrané</p>
<h2>Vltavská kaskáda</h2>
</div>
<div class="totals">
<p class="tot"><b>$(F $sumV 0)</b> mil. m³ <span class="lbl">objem při HMP</span></p>
<p class="tot"><b>$(F $sumP 0)</b> MW <span class="lbl">+ PVE 45 MW</span></p>
</div>
</div>
$svg
<table class="data">
<tr><th class="rh"></th>$th</tr>
<tr><td class="rh">HMP <span class="u">m n. m.</span></td>$rH</tr>
<tr><td class="rh">Objem při HMP <span class="u">mil. m³</span></td>$rV</tr>
<tr><td class="rh">Výkon <span class="u">MW</span></td>$rP</tr>
</table>
<p class="source">HMP = horní hladina manipulačního prostoru · * + PVE Štěchovice II 45 MW · Zdroj: model simulátoru (PVL, ČEZ) · osy zalomeny</p>
<aside>Hladiny, objemy (z čar objemů PVL) a výkony soustrojí podle modelu simulátoru Vltavské kaskády. Délky ve skutečném měřítku, výšky převýšené; prázdné úseky mezi Lipnem a Hněvkovicemi jsou na obou osách stažené. Délka nádrže Lipno II je schematická.</aside>
</section>
"@

$css = @'
:root { --ink:#14213D; --paper:#F7F8F5; --soft:#3D4757; --muted:#6B7688; --water:#2E7BD6; --line:#D9DEE5; --head:#EDF0F4; }
section { padding:80px 128px 120px; background:var(--paper); color:var(--ink); font-family:'Inter', Arial, sans-serif; }
h2 { font-family:'Space Grotesk', Arial, sans-serif; font-weight:700; font-size:64px; line-height:1.05; margin:0; color:var(--ink); }
.eyebrow { font-size:24px; font-weight:600; letter-spacing:0.08em; text-transform:uppercase; color:var(--water); margin:0 0 10px; }
.prof-slide .top { display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:8px; }
.prof-slide .totals { display:flex; gap:48px; }
.prof-slide .tot { font-size:28px; color:var(--soft); margin:0; text-align:right; }
.prof-slide .tot b { font-family:'Space Grotesk', Arial, sans-serif; font-size:52px; color:var(--ink); }
.prof-slide .tot .lbl { display:block; font-size:24px; color:var(--muted); }
.prof-slide .prof { display:block; width:1664px; height:496px; }
.prof-slide .data { width:1664px; border-collapse:collapse; margin-top:6px; table-layout:fixed; }
.prof-slide .data th, .prof-slide .data td { font-size:30px; padding:6px 4px; text-align:center; border-bottom:1px solid var(--line); }
.prof-slide .data th { font-size:24px; vertical-align:bottom; font-weight:700; color:var(--ink); background:var(--head); white-space:nowrap; }
.prof-slide .data td { font-family:'Space Grotesk', Arial, sans-serif; font-weight:600; color:var(--ink); }
.prof-slide .data .rh { width:236px; text-align:left; font-family:'Inter', Arial, sans-serif; font-size:24px; font-weight:600; color:var(--soft); }
.prof-slide .data .u { display:block; font-size:22px; font-weight:400; color:var(--muted); }
.prof-slide .no { display:inline-block; width:30px; height:30px; line-height:30px; border-radius:15px; background:var(--ink); color:var(--paper); font-size:20px; margin:0 auto 4px; display:block; }
.source { position:absolute; left:128px; bottom:48px; width:1664px; font-size:24px; color:var(--muted); margin:0; }
'@

$deck = @"
{"v":5,"createdOnFiles":{"v":1,"at":"2026-12-05T21:26:35Z"},"lists":"css","format":{"v":1,"shared":["project/deck.css"]},
"title":"Vltavská kaskáda – podélný profil","order":["profil"],"cover":"profil",
"sections":{"s1":{"description":"Podélný profil kaskády s HMP, objemy a výkony","start":"profil"}},
"faces":{"space-grotesk":{"family":"Space Grotesk","href":"https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300..700&display=swap"},
"inter":{"family":"Inter","href":"https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap"}},"designSystems":[]}
"@
$enc = New-Object Text.UTF8Encoding($false)
New-Item -ItemType Directory -Force (Join-Path $root 'project\slides') | Out-Null
[IO.File]::WriteAllText((Join-Path $root 'project\deck.json'), $deck, $enc)
[IO.File]::WriteAllText((Join-Path $root 'project\deck.css'), $css, $enc)
[IO.File]::WriteAllText((Join-Path $root 'project\slides\profil.html'), $slide, $enc)
# náhled pro kontrolu (prohlížeč)
$prev = "<!DOCTYPE html><html><head><meta charset=utf-8><link rel=stylesheet href=""https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300..700&family=Inter:wght@400;600;700&display=swap""><style>body{margin:0} section{position:relative;width:1920px;height:1080px;box-sizing:border-box;overflow:hidden} aside{display:none} $css</style></head><body>$slide</body></html>"
[IO.File]::WriteAllText((Join-Path $root 'preview.html'), $prev, $enc)
"OK $root  svg=$([Math]::Round($svg.Length/1024,1)) KB"
