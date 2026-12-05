# Podélný profil Vltavské kaskády -> schema\vltavska-kaskada-profil.drawio (+ PNG exportem z draw.io)
# Použití: powershell -ExecutionPolicy Bypass -File tools\build_schema.ps1
# Hladiny, objemy a soustrojí = core.js DAMS_DEF / PVE_DEF (data PVL, ČEZ). Dno údolí je schematické (přímky).
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$outDir = Join-Path $root 'schema'; New-Item -ItemType Directory -Force $outDir | Out-Null
$IC = [Globalization.CultureInfo]::InvariantCulture
$CS = [Globalization.CultureInfo]::GetCultureInfo('cs-CZ')
function N([double]$v) { $v.ToString('0.##', $IC) }
function F([double]$v, [int]$d) { $v.ToString("N$d", $CS).Replace([char]0xA0, ' ') }
function G([double]$v) { $v.ToString('#,##0.##', $CS).Replace([char]0xA0, ' ') }
function Esc([string]$s) { [Security.SecurityElement]::Escape($s) }

# ---- měřítko ----
$PW = 2480; $PH = 1754
$kmL = 378; $kmR = 52; $x0 = 110; $x1 = 2420
$hT = 740; $hB = 170; $y0 = 420; $y1 = 1530
# svislá osa zalomená: v měřítku jen pásma s díly (Lipno I, Lipno II, kaskáda od Hněvkovic), prázdné výšky mezi nimi stažené na $G px
$hT = 735; $G = 40
$bands = @(@(735, 695), @(570, 540), @(380, 170))   # [horní, dolní] m n. m. ve skutečném měřítku
# vodorovná osa zalomená ve volném úseku Vltavy Lipno II – vzdutí Hněvkovic (km 316–232), stažen na $GX px
$GX = 80
$xbands = @(@($kmL, 316), @(232, $kmR))
$kx = (($x1 - $x0) - $GX) / (($xbands | % { $_[0] - $_[1] } | Measure-Object -Sum).Sum)
$ky = (($y1 - $y0) - 2 * $G) / (($bands | % { $_[0] - $_[1] } | Measure-Object -Sum).Sum)
function X([double]$km) {
  $x = $x0; $prev = $null
  foreach ($b in $xbands) {
    if ($prev) { if ($km -ge $b[0]) { return $x + ($prev - $km) / ($prev - $b[0]) * $GX }; $x += $GX }
    if ($km -ge $b[1]) { return $x + ($b[0] - $km) * $kx }
    $x += ($b[0] - $b[1]) * $kx; $prev = $b[1]
  }
  $x + ($xbands[-1][1] - $km) * $kx
}
function Y([double]$h) {
  $y = $y0; $prev = $null
  foreach ($b in $bands) {
    if ($prev) { if ($h -ge $b[0]) { return $y + ($prev - $h) / ($prev - $b[0]) * $G }; $y += $G }
    if ($h -ge $b[1]) { return $y + ($b[0] - $h) * $ky }
    $y += ($b[0] - $b[1]) * $ky; $prev = $b[1]
  }
  $y + ($bands[-1][1] - $h) * $ky
}

# ---- díla (core.js) ----
# k0,b0 = hráz a dno u hráze; k1,b1 = konec dna nádrže (u kaskády dolní voda díla nad ním - 2 m; jinak délka vzdutí)
$dams = @(
 @{id='lipno1';n='Lipno I';km=329.5;st=716.10;z=724.90;r=725.60;cr=728.62;Vs=23.354;Vz=276.345;Vr=309.502;u=2;P=60;b0=705.6;bd=703.5;L=42;w=13;kind='zásobní'},
 @{id='lipno2';n='Lipno II';km=319.1;st=557.60;z=562.70;r=563.35;cr=564.11;Vs=0.222;Vz=1.664;Vr=1.96;u=1;P=1.5;b0=553.1;bd=547.6;L=1.5;w=7;kind='vyrovnávací'},
 @{id='hnev';n='Hněvkovice';km=210.4;st=364.60;z=370.10;r=370.10;cr=372.60;Vs=8.94;Vz=21.09;Vr=21.09;u=2;P=4.8;b0=352.0;bd=347.0;L=16;w=8;kind='vodárenská a energetická'},
 @{id='kor';n='Kořensko';km=200.4;st=347.80;z=352.60;r=353.60;cr=354.50;Vs=1.07;Vz=2.80;Vr=3.25;u=2;P=1.9;b0=343.5;bd=343.6;up='hnev';w=7;kind='jez s MVE'},
 @{id='orlik';n='Orlík';km=144.65;st=329.60;z=349.90;r=353.60;cr=354.60;Vs=280.0;Vz=623.08;Vr=716.5;u=4;P=91;b0=284.0;bd=279.5;up='kor';w=14;kind='zásobní'},
 @{id='kamyk';n='Kamýk';km=134.7;st=282.10;z=284.60;r=284.60;cr=287.10;Vs=8.32;Vz=12.97;Vr=12.97;u=4;P=10;b0=266.0;bd=263.5;up='orlik';w=9;kind='vyrovnávací'},
 @{id='slapy';n='Slapy';km=91.5;st=246.60;z=270.60;r=270.60;cr=279.20;Vs=68.8;Vz=269.3;Vr=269.3;u=3;P=48;b0=213.0;bd=211.5;up='kamyk';w=13;kind='zásobní'},
 @{id='stech';n='Štěchovice';km=84.4;st=215.80;z=219.40;r=219.40;cr=220.80;Vs=6.24;Vz=10.45;Vr=10.45;u=2;P=11.25;b0=200.0;bd=195.5;up='slapy';w=9;kind='vyrovnávací'},
 @{id='vrane';n='Vrané';km=71.3;st=199.10;z=200.10;r=200.10;cr=203.60;Vs=8.58;Vz=11.10;Vr=11.10;u=2;P=6.94;b0=185.0;bd=188.2;up='stech';w=9;kind='vyrovnávací'}
)
$byId = @{}; foreach ($d in $dams) { $byId[$d.id] = $d }
foreach ($d in $dams) {
  if ($d.up) { $u = $byId[$d.up]; $d.k1 = $u.km - 0.1; $d.b1 = $u.bd; $d.clip = $true }
  else { $d.k1 = $d.km + $d.L * ($d.r - $d.b0) / ($d.z - $d.b0); $d.b1 = $d.r; $d.clip = $false }
}

# ---- XML ----
$sb = New-Object Text.StringBuilder
$script:id = 2
function Cell([string]$val, [string]$style, [double]$x, [double]$y, [double]$w, [double]$h) {
  $i = $script:id++
  [void]$sb.AppendLine("<mxCell id=""c$i"" value=""$(Esc $val)"" style=""$style"" vertex=""1"" parent=""1""><mxGeometry x=""$(N $x)"" y=""$(N $y)"" width=""$(N $w)"" height=""$(N $h)"" as=""geometry""/></mxCell>")
}
function Line($pts, [string]$style) {
  $i = $script:id++; $a = $pts[0]; $b = $pts[$pts.Count - 1]
  $mid = ''; if ($pts.Count -gt 2) { $mid = '<Array as="points">' + (($pts[1..($pts.Count - 2)] | % { "<mxPoint x=""$(N $_[0])"" y=""$(N $_[1])""/>" }) -join '') + '</Array>' }
  [void]$sb.AppendLine("<mxCell id=""c$i"" value="""" style=""$style"" edge=""1"" parent=""1""><mxGeometry relative=""1"" as=""geometry""><mxPoint x=""$(N $a[0])"" y=""$(N $a[1])"" as=""sourcePoint""/><mxPoint x=""$(N $b[0])"" y=""$(N $b[1])"" as=""targetPoint""/>$mid</mxGeometry></mxCell>")
}
function Poly($pts, [string]$style) { # pts = pixely
  $xs = $pts | % { $_[0] }; $ys = $pts | % { $_[1] }
  $mx = ($xs | Measure-Object -Min -Max); $my = ($ys | Measure-Object -Min -Max)
  $w = [Math]::Max($mx.Maximum - $mx.Minimum, 0.5); $h = [Math]::Max($my.Maximum - $my.Minimum, 0.5)
  $pc = ($pts | % { "[$(N ([Math]::Round(($_[0]-$mx.Minimum)/$w,5))),$(N ([Math]::Round(($_[1]-$my.Minimum)/$h,5)))]" }) -join ','
  Cell '' "shape=mxgraph.basic.polygon;polyCoords=[$pc];polyline=0;html=1;$style" $mx.Minimum $my.Minimum $w $h
}
function KP($k, $h) { , @((X $k), (Y $h)) }

$fontF = 'fontFamily=Segoe UI;'
# pozadí, nadpis
Cell '' "rounded=0;fillColor=#ffffff;strokeColor=none;" 0 0 $PW $PH
Cell '<b>Vltavská kaskáda – podélný profil</b>' "text;html=1;align=left;verticalAlign=top;fontSize=34;fontColor=#0d1622;$fontF" 110 28 1300 50
Cell 'Horní hladina manipulačního prostoru (HMP), objem nádrže při HMP a instalovaný výkon elektrárny. Délky ve skutečném měřítku, výšky převýšeny; osy jsou mezi Lipnem a Hněvkovicemi zalomené.' "text;html=1;align=left;verticalAlign=top;fontSize=17;fontColor=#465365;$fontF" 110 78 1500 30

# mřížka a osy
foreach ($gh in @(200, 250, 300, 350, 550, 700, 725)) {
  Line @((KP $kmL $gh), (KP $kmR $gh)) "endArrow=none;html=1;strokeColor=#edf0f4;strokeWidth=1;"
  Cell "$gh" "text;html=1;align=right;verticalAlign=middle;fontSize=14;fontColor=#7a8698;$fontF" 40 ((Y $gh) - 10) 62 20
}
for ($q = 0; $q -lt $bands.Count - 1; $q++) { # značka zalomení
  $ya = Y $bands[$q][1]; $yb = Y $bands[$q + 1][0]
  foreach ($yy in @($ya, $yb)) { Line @(@($x0, $yy), @($x1, $yy)) "endArrow=none;html=1;strokeColor=#b8c0cc;strokeWidth=1;dashed=1;dashPattern=8 6;" }
  $ym = ($ya + $yb) / 2
  Line @(@(92, ($ym - 12)), @(112, ($ym - 4)), @(92, ($ym + 4)), @(112, ($ym + 12))) "endArrow=none;html=1;strokeColor=#465365;strokeWidth=2;rounded=0;"
  Cell 'osa zalomena' "text;html=1;align=right;verticalAlign=middle;fontSize=12;fontColor=#7a8698;fontStyle=2;$fontF" ($x1 - 200) ($ym - 9) 200 18
}
Cell 'm n. m.' "text;html=1;align=right;verticalAlign=middle;fontSize=14;fontColor=#7a8698;$fontF" 30 ((Y 735) - 10) 72 20

# terén (dno údolí)
$bed = @( (KP 378 (705.6 + (378 - 329.5) * (19.3 / 42))), (KP 329.5 705.6), (KP 329.3 703.5),
  (KP (($byId.lipno2).k1) 563.35), (KP 319.1 553.1), (KP 318.9 547.6), (KP 226.4 370.1), (KP 210.4 352.0), (KP 210.3 347.0),
  (KP 200.4 343.5), (KP 200.3 343.6), (KP 144.65 284.0), (KP 144.55 279.5), (KP 134.7 266.0), (KP 134.6 263.5),
  (KP 91.5 213.0), (KP 91.4 211.5), (KP 84.4 200.0), (KP 84.3 195.5), (KP 71.3 185.0), (KP 71.2 188.2), (KP 52 184.5) )
$earth = $bed + @((KP 52 $hB), (KP 378 $hB))
Poly $earth "fillColor=#e9dfcc;strokeColor=none;gradientColor=#cdbd9f;gradientDirection=south;"
Line $bed "endArrow=none;html=1;strokeColor=#98835f;strokeWidth=2;"

# volné úseky řeky (hladina ~1,5 m nad dnem)
function River($a, $b) { Line @((KP $a[0] ($a[1] + 1.5)), (KP $b[0] ($b[1] + 1.5))) "endArrow=none;html=1;strokeColor=#2468c4;strokeWidth=3;" }
River @(378, (705.6 + (378 - 329.5) * (19.3 / 42))) @($byId.lipno1.k1, 725.6)
River @(329.3, 703.5) @($byId.lipno2.k1, 563.35)
River @(318.9, 547.6) @(226.4, 370.1)
River @(71.2, 188.2) @(52, 184.5)
# odpadní tunel Lipna I
Line @((KP 328.9 662), (KP 319.5 551)) "endArrow=block;endSize=6;html=1;strokeColor=#5d6672;strokeWidth=1.5;dashed=1;dashPattern=6 4;"
Cell 'odpadní tunel elektrárny Lipno I (schematicky)' "text;html=1;align=left;verticalAlign=middle;fontSize=13;fontColor=#5d6672;fontStyle=2;$fontF" ((X 318.6) + 12) ((Y 557) - 10) 300 20

# nádrže po vrstvách
function Layer($d, [double]$lo, [double]$hi, [string]$style) {
  if ($hi -le $lo) { return }
  $kb = { param($h) if ($h -ge $d.b1) { $d.k1 } else { $d.km + ($h - $d.b0) / ($d.b1 - $d.b0) * ($d.k1 - $d.km) } }
  $p = New-Object Collections.ArrayList
  [void]$p.Add((KP $d.km $hi)); [void]$p.Add((KP (& $kb $hi) $hi))
  if ($hi -gt $d.b1) { [void]$p.Add((KP $d.k1 ([Math]::Max($lo, $d.b1)))) }
  if ($lo -lt $d.b1) { [void]$p.Add((KP (& $kb $lo) $lo)) }
  [void]$p.Add((KP $d.km $lo))
  Poly $p.ToArray() $style
}
foreach ($d in $dams) {
  Layer $d $d.b0 $d.st 'fillColor=#8fb0d6;strokeColor=none;'
  Layer $d $d.st $d.z 'fillColor=#3f8ae0;strokeColor=none;'
  Layer $d $d.z $d.r 'fillColor=#f7c9a8;strokeColor=#e0703f;strokeWidth=1;dashed=1;dashPattern=3 3;opacity=85;'
  Line @((KP $d.km $d.z), (KP (& { if ($d.z -ge $d.b1) { $d.k1 } else { $d.km + ($d.z - $d.b0) / ($d.b1 - $d.b0) * ($d.k1 - $d.km) } }) $d.z)) "endArrow=none;html=1;strokeColor=#174f9b;strokeWidth=2;"
}
# hráze (šířka není v měřítku)
foreach ($d in $dams) {
  $xc = X $d.km; $yt = Y $d.cr; $yb = Y ([Math]::Min($d.b0, $d.bd) - 1)
  Poly @(@(($xc - $d.w * 0.25), $yt), @(($xc + $d.w * 0.15), $yt), @(($xc + $d.w * 0.5), $yb), @(($xc - $d.w * 0.5), $yb)) 'fillColor=#9aa3b0;strokeColor=#4e5764;strokeWidth=1;'
}

# osa km a obce
Line @(@($x0, ($y1 + 4)), @($x1, ($y1 + 4))) "endArrow=none;html=1;strokeColor=#7a8698;strokeWidth=1;"
foreach ($xa in @((X 316), (X 232))) { Line @(@($xa, $y0), @($xa, $y1)) "endArrow=none;html=1;strokeColor=#b8c0cc;strokeWidth=1;dashed=1;dashPattern=8 6;" }
$xm = ((X 316) + (X 232)) / 2
Line @(@(($xm - 12), ($y1 + 16)), @(($xm - 4), ($y1 - 6)), @(($xm + 4), ($y1 + 16)), @(($xm + 12), ($y1 - 6))) "endArrow=none;html=1;strokeColor=#465365;strokeWidth=2;rounded=0;"
Cell 'osa zalomena (km 316–232)' "text;html=1;align=center;verticalAlign=top;fontSize=12;fontColor=#7a8698;fontStyle=2;$fontF" ($xm - 90) ($y1 + 20) 180 18
for ($k = 375; $k -ge 75; $k -= 25) {
  if ($k -lt 316 -and $k -gt 232) { continue }
  Line @(@((X $k), ($y1 + 4)), @((X $k), ($y1 + 12))) "endArrow=none;html=1;strokeColor=#7a8698;"
  Cell "$k" "text;html=1;align=center;verticalAlign=top;fontSize=14;fontColor=#7a8698;$fontF" ((X $k) - 30) ($y1 + 13) 60 20
}
Cell 'říční km (od ústí do Labe)  →  směr toku' "text;html=1;align=left;verticalAlign=top;fontSize=14;fontColor=#7a8698;$fontF" $x0 ($y1 + 34) 420 20
$places = @(@(345,'Frymburk'),@(316,'Vyšší Brod'),@(282,'Český Krumlov'),@(240,'České Budějovice (Malše)'),@(201.5,'Týn n. Vlt. (Lužnice)'),
  @(169,'Zvíkov (Otava)'),@(78.5,'Davle (Sázava)'),@(62.5,'Praha-Zbraslav'),@(56,'Praha'))
foreach ($p in $places) {
  $xp = X $p[0]
  Cell '' "ellipse;fillColor=#465365;strokeColor=none;" ($xp - 3) ($y1 - 9) 6 6
  $len = $p[1].Length * 7.2 + 6
  $surf = $y1; foreach ($q in 0..($bed.Count - 2)) { $a = $bed[$q]; $b = $bed[$q + 1]; if ($xp -ge $a[0] -and $xp -le $b[0] -and $b[0] -gt $a[0]) { $surf = $a[1] + ($xp - $a[0]) / ($b[0] - $a[0]) * ($b[1] - $a[1]) } }
  foreach ($d in $dams) { if ($p[0] -lt $d.k1 -and $p[0] -gt $d.km) { $surf = [Math]::Min($surf, (Y $d.r)) } }
  if (($y1 - 14) - ($surf + 10) -ge $len) { Cell $p[1] "text;html=1;horizontal=0;align=left;verticalAlign=middle;fontSize=13;fontColor=#5c4a2c;$fontF" ($xp - 10) ($y1 - 14 - $len) 20 $len }
  else { Line @(@($xp, ($y1 - 9)), @($xp, ($surf - 8))) "endArrow=none;html=1;strokeColor=#465365;strokeWidth=1;dashed=1;dashPattern=2 3;"
         Cell $p[1] "text;html=1;horizontal=0;align=left;verticalAlign=middle;fontSize=13;fontColor=#5c4a2c;$fontF" ($xp - 10) ($surf - 12 - $len) 20 $len }
}

# kartičky děl
$n = $dams.Count; $cw = 242; $gap = (($x1 - $x0) - $n * $cw) / ($n - 1); $cy = 140; $ch = 232
$i = 0
foreach ($d in $dams) {
  $cx = $x0 + $i * ($cw + $gap); $i++
  $dec = { param($v) if ($v -lt 10) { F $v 2 } else { F $v 1 } }
  $Pt = $d.u * $d.P
  $txt = "<div style='font-size:20px;font-weight:700;color:#0d1622'>$($d.n)</div>" +
    "<div style='font-size:13px;color:#7a8698;margin-bottom:6px'>ř. km $(F $d.km 1) · $($d.kind)</div>" +
    "<div style='font-size:14px;color:#465365'>HMP</div><div style='font-size:18px;font-weight:700;color:#174f9b'>$(F $d.z 2) m n. m.</div>" +
    "<div style='font-size:14px;color:#465365;margin-top:4px'>Objem při HMP</div><div style='font-size:18px;font-weight:700;color:#174f9b'>$(& $dec $d.Vz) mil. m³</div>" +
    "<div style='font-size:12px;color:#7a8698'>stálé nadržení $(& $dec $d.Vs) · manipulační $(& $dec ($d.Vz - $d.Vs))</div>"
  if ($d.r -gt $d.z) { $txt += "<div style='font-size:12px;color:#c25a2a'>retenční nad HMP +$(& $dec ($d.Vr - $d.Vz)) do $(F $d.r 2)</div>" }
  $txt += "<div style='font-size:14px;color:#465365;margin-top:4px'>Výkon</div><div style='font-size:18px;font-weight:700;color:#0f7a33'>$(G $Pt) MW <span style='font-size:13px;font-weight:400;color:#7a8698'>($($d.u) × $(G $d.P) MW)</span></div>"
  if ($d.id -eq 'stech') { $txt += "<div style='font-size:13px;color:#0f7a33'>+ PVE Štěchovice II 45 MW</div>" }
  Cell $txt "rounded=1;arcSize=4;html=1;whiteSpace=wrap;align=left;verticalAlign=top;spacingLeft=12;spacingTop=6;fillColor=#f8fafc;strokeColor=#cbd3de;$fontF" $cx $cy $cw $ch
  Line @(@(($cx + $cw / 2), ($cy + $ch)), @((X $d.km), ((Y $d.cr) - 3))) "endArrow=oval;endSize=5;endFill=1;html=1;strokeColor=#9aa3b0;strokeWidth=1.2;"
}

# souhrn
$sumV = ($dams | % { $_.Vz } | Measure-Object -Sum).Sum; $sumP = ($dams | % { $_.u * $_.P } | Measure-Object -Sum).Sum
Cell "<b>Celkem</b> &nbsp; objem při HMP $(F $sumV 0) mil. m³ &nbsp;·&nbsp; výkon $(F $sumP 1) MW + PVE Štěchovice II 45 MW" "text;html=1;align=right;verticalAlign=top;fontSize=18;fontColor=#0d1622;$fontF" 1300 34 1120 30

# legenda a měřítko
$ly = 1610
function Sw($x, $fill, $stroke, $label) {
  Cell '' "rounded=0;fillColor=$fill;strokeColor=$stroke;dashed=$([int]($stroke -eq '#e0703f'));" $x $ly 34 20
  Cell $label "text;html=1;align=left;verticalAlign=middle;fontSize=15;fontColor=#465365;$fontF" ($x + 42) ($ly - 2) 330 24
}
Sw 110 '#8fb0d6' 'none' 'prostor stálého nadržení'
Sw 410 '#3f8ae0' 'none' 'manipulační (zásobní) prostor – do HMP'
Sw 790 '#f7c9a8' '#e0703f' 'ovladatelný retenční prostor nad HMP'
Sw 1150 '#e9dfcc' '#98835f' 'údolí (dno schematicky)'
Sw 1430 '#9aa3b0' '#4e5764' 'hráz / jez (šířka mimo měřítko)'
# měřítka
$sx = 1930; $sy = 1680
Cell '<b>Měřítko</b>' "text;html=1;align=left;verticalAlign=top;fontSize=15;fontColor=#0d1622;$fontF" $sx ($sy - 76) 200 22
Line @(@($sx, $sy), @(($sx + 25 * $kx), $sy)) "endArrow=none;startArrow=none;html=1;strokeColor=#0d1622;strokeWidth=3;"
Cell '25 km' "text;html=1;align=center;verticalAlign=top;fontSize=14;fontColor=#0d1622;$fontF" $sx ($sy + 4) (25 * $kx) 20
$vx = $sx + 25 * $kx + 50
Line @(@($vx, $sy), @($vx, ($sy - 25 * $ky))) "endArrow=none;html=1;strokeColor=#0d1622;strokeWidth=3;"
Cell '25 m' "text;html=1;align=left;verticalAlign=middle;fontSize=14;fontColor=#0d1622;$fontF" ($vx + 8) ($sy - 56) 60 20
$ex = [Math]::Round(($ky) / ($kx / 1000) / 10) * 10
Cell "převýšení ≈ $ex : 1 (mimo zalomení os)" "text;html=1;align=left;verticalAlign=middle;fontSize=14;fontColor=#465365;$fontF" $sx ($sy + 26) 300 20
$note = 'HMP = horní hladina manipulačního prostoru (u Lipna I, Orlíku a Slap zásobního). Hladiny, objemy (čáry objemů PVL) a výkony soustrojí podle modelu simulátoru Vltavské kaskády (PVL, ČEZ). ' +
  'Délky vzdutí: Lipno I ≈ 42 km (přes 40 km, k Nové Peci), Hněvkovice ≈ 16 km; Kořensko až Slapy a Vrané vzdouvají až k hrázi nad sebou (Orlík při max. hladině zatopí jez Kořensko a vzdutí dosahuje ~68 km). Délka nádrže Lipno II neověřena – schematicky. Dno údolí kresleno přímkami mezi patami hrází, ne podle zaměření.'
Cell $note "text;html=1;whiteSpace=wrap;align=left;verticalAlign=top;fontSize=13;fontColor=#7a8698;$fontF" 110 1650 1760 70

$xml = "<mxfile host=""build_schema.ps1""><diagram id=""vk"" name=""Vltavská kaskáda""><mxGraphModel dx=""$PW"" dy=""$PH"" grid=""0"" gridSize=""10"" guides=""1"" page=""1"" pageScale=""1"" pageWidth=""$PW"" pageHeight=""$PH"" background=""#ffffff"" math=""0"" shadow=""0""><root><mxCell id=""0""/><mxCell id=""1"" parent=""0""/>`n" + $sb.ToString() + "</root></mxGraphModel></diagram></mxfile>"
$f = Join-Path $outDir 'vltavska-kaskada-profil.drawio'
[IO.File]::WriteAllText($f, $xml, (New-Object Text.UTF8Encoding($false)))
"OK $f"
$exe = 'C:\Program Files\draw.io\draw.io.exe'
if (Test-Path $exe) {
  $png = Join-Path $outDir 'vltavska-kaskada-profil.png'
  & $exe -x -f png -b 0 -o $png $f 2>$null | Out-Null
  if (Test-Path $png) { "OK $png" } else { 'PNG export selhal' }
}
