# Sestaví jediný soubor energie-zive.html (funguje po otevření odkudkoli, data si tahá z větve `data` na GitHubu)
$ErrorActionPreference='Stop'; $u=New-Object Text.UTF8Encoding($false); $s="$PSScriptRoot\src"
$h=[IO.File]::ReadAllText("$s\page.html",$u)
foreach($p in @('GEO','geo.js'),@('ASK','ask.js'),@('VLTAVA','vltava.js'),@('PROFIL','profil.js'),@('APP','app.js'),@('TV','tv.js')){ $h=$h.Replace("/*$($p[0])*/",[IO.File]::ReadAllText("$s\$($p[1])",$u).Replace('</script','<\/script')) }
# náhled elektrárny: kresby a data děl se berou přímo ze simulátoru, aby se obě verze nerozešly
$r=Split-Path $PSScriptRoot; function Cut($t,$a,$b){ $i=$t.IndexOf($a); $j=$t.IndexOf($b,$i+1); if($i -lt 0 -or $j -lt 0){ throw "build: nenalezeno '$a' / '$b'" }; $t.Substring($i,$j-$i) }
$core=[IO.File]::ReadAllText("$r\core.js",$u); $det=[IO.File]::ReadAllText("$r\detail.js",$u); $ui=[IO.File]::ReadAllText("$r\ui.html",$u)
$coreJs=(Cut $core 'const G = 9.81' 'const PVE_DEF')+"`n"+(Cut $core 'class Dam {' 'function O_flood')
$draw=@((Cut $ui 'function rnd(seed)' "`n"),(Cut $ui 'function el(t,a,p)' "`n"),(Cut $ui 'function skyStops' "`nfunction "),(Cut $det 'function makeSpray(' 'function buildDside('),(Cut $det 'const dd={};' 'function renderDside('),(Cut $det 'function buildLipnoDetail(' '/* ---------- MODELY TURB'),(Cut $core 'const PVE_DEF' '/* p'),(Cut $det 'function buildPveDetail(' 'function buildPveSide('),(Cut $det 'function animPve(' '/* ---------- N'),(Cut $det 'function drawTurbine(' 'const KINDNAME'),(Cut $det 'const KINDNAME' "`n")) -join "`n"
$rez=[IO.File]::ReadAllText("$s\rez.js",$u).Replace('/*CORE*/',$coreJs).Replace('/*DRAW*/',$draw)
$h=$h.Replace('/*REZ*/',$rez.Replace('</script','<\/script'))
$v=-join([Security.Cryptography.MD5]::Create().ComputeHash($u.GetBytes($h))[0..4]|%{$_.ToString('x2')}); $h=$h.Replace('/*BUILD*/',$v)
[IO.File]::WriteAllText((Join-Path (Split-Path $PSScriptRoot) 'energie-zive.html'),$h,$u); "energie-zive.html: $($h.Length)"
