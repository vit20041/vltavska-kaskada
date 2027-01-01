# Sestaví jediný soubor energie-zive.html (funguje po otevření odkudkoli, data si tahá z větve `data` na GitHubu)
$ErrorActionPreference='Stop'; $u=New-Object Text.UTF8Encoding($false); $s="$PSScriptRoot\src"
$h=[IO.File]::ReadAllText("$s\page.html",$u)
foreach($p in @('GEO','geo.js'),@('ASK','ask.js'),@('VLTAVA','vltava.js'),@('PROFIL','profil.js'),@('APP','app.js')){ $h=$h.Replace("/*$($p[0])*/",[IO.File]::ReadAllText("$s\$($p[1])",$u).Replace('</script','<\/script')) }
[IO.File]::WriteAllText((Join-Path (Split-Path $PSScriptRoot) 'energie-zive.html'),$h,$u); "energie-zive.html: $($h.Length)"
