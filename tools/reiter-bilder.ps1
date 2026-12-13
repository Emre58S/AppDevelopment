# Datei: tools/reiter-bilder.ps1 — Teile der Holz-Reiterleiste aus dem Entwurf des Nutzers (14.12.)
#
# Quelle: tools/entwurf/menue-regal.png (416 x 662, Leiste unten bei y 616..654). Ausgeschnitten werden:
#   reiter-feld.png  – ein Feld der Leiste: Holz (sauberes Stück ohne Schrift, in die Breite gezogen) + Fuge rechts
#   reiter-an.png    – das gewählte, hellere Brett (linke/rechte Kante aus dem Entwurf, Mitte gezogen, Ecken rund)
#   reiter-pfad/trick/online.png – Symbole, vom Holz freigestellt (weiß mit Alpha; Farbe setzt die App)
#   (Pokal: Symbol in der App – Gold auf hellem Holz lässt sich nicht sauber freistellen)
# Alles 4-fach vergrößert (weich), damit es auf dem Handy nicht pixelig wirkt.
# Aufruf: powershell -ExecutionPolicy Bypass -File tools/reiter-bilder.ps1

Add-Type -AssemblyName System.Drawing
$root = (Get-Location).Path
$quelle = Join-Path $root "tools/entwurf/menue-regal.png"
$ziel = Join-Path $root "assets/nav"
New-Item -ItemType Directory -Force $ziel | Out-Null
$bild = [System.Drawing.Bitmap]::FromFile($quelle)
$Z = 4

function Neu($w, $h) {
  $b = New-Object System.Drawing.Bitmap ([int]$w), ([int]$h), ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  return $b
}
# Ausschnitt (x, y, w, h im Entwurf) vergrößert an (dx, dy, dw, dh) im Ziel zeichnen
function Zeichne($ziel, $x, $y, $w, $h, $dx, $dy, $dw, $dh) {
  $g = [System.Drawing.Graphics]::FromImage($ziel)
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.PixelOffsetMode = 'Half'
  $attr = New-Object System.Drawing.Imaging.ImageAttributes
  $attr.SetWrapMode([System.Drawing.Drawing2D.WrapMode]::TileFlipXY)
  $g.DrawImage($bild, (New-Object System.Drawing.Rectangle ([int]$dx), ([int]$dy), ([int]$dw), ([int]$dh)), $x, $y, $w, $h, 'Pixel', $attr)
  $g.Dispose()
}

$TOP = 616; $BOT = 654; $H = $BOT - $TOP

# --- Feld: sauberes Holz (x 11..21) auf 84 Breite gezogen, dann die Fuge (x 95..101)
$feld = Neu (90 * $Z) ($H * $Z)
Zeichne $feld 11 $TOP 10 $H 0 0 (84 * $Z) ($H * $Z)
Zeichne $feld 95 $TOP 6 $H (84 * $Z) 0 (6 * $Z) ($H * $Z)
$feld.Save((Join-Path $ziel "reiter-feld.png"), [System.Drawing.Imaging.ImageFormat]::Png); $feld.Dispose()

# --- Gewähltes Brett: Kanten links (282..290) und rechts (363..371), Mitte (290..293) gezogen; oben ab y 609
$T2 = 609; $H2 = $BOT - $T2
$an = Neu (89 * $Z) ($H2 * $Z)
Zeichne $an 282 $T2 8 $H2 0 0 (8 * $Z) ($H2 * $Z)
Zeichne $an 290 $T2 3 $H2 (8 * $Z) 0 (73 * $Z) ($H2 * $Z)
Zeichne $an 363 $T2 8 $H2 (81 * $Z) 0 (8 * $Z) ($H2 * $Z)
# obere Ecken rund: außerhalb eines Kreises (Radius 5) durchsichtig
$r = 5 * $Z
for ($y = 0; $y -lt $r; $y++) {
  for ($x = 0; $x -lt $r; $x++) {
    $d = [Math]::Sqrt(($r - $x - 0.5) * ($r - $x - 0.5) + ($r - $y - 0.5) * ($r - $y - 0.5))
    if ($d -gt $r) {
      $an.SetPixel($x, $y, [System.Drawing.Color]::Transparent)
      $an.SetPixel($an.Width - 1 - $x, $y, [System.Drawing.Color]::Transparent)
    }
  }
}
$an.Save((Join-Path $ziel "reiter-an.png"), [System.Drawing.Imaging.ImageFormat]::Png); $an.Dispose()

# --- Symbole freistellen: Hintergrund = mittlere Farbe am Rand des Ausschnitts
function Freistellen($name, $x, $y, $w, $h, $farbig) {
  $b = Neu ($w * $Z) ($h * $Z)
  Zeichne $b $x $y $w $h 0 0 ($w * $Z) ($h * $Z)
  $W = $b.Width; $Hh = $b.Height
  $rs = 0; $gs = 0; $bs = 0; $n = 0
  for ($i = 0; $i -lt $W; $i++) { foreach ($j in 0, ($Hh - 1)) { $c = $b.GetPixel($i, $j); $rs += $c.R; $gs += $c.G; $bs += $c.B; $n++ } }
  for ($j = 0; $j -lt $Hh; $j++) { foreach ($i in 0, ($W - 1)) { $c = $b.GetPixel($i, $j); $rs += $c.R; $gs += $c.G; $bs += $c.B; $n++ } }
  $br = $rs / $n; $bg = $gs / $n; $bb = $bs / $n
  # größter Abstand zum Holz im Ausschnitt = volle Deckkraft
  $max = 1
  for ($j = 0; $j -lt $Hh; $j++) { for ($i = 0; $i -lt $W; $i++) {
    $c = $b.GetPixel($i, $j)
    $d = [Math]::Sqrt(($c.R - $br) * ($c.R - $br) + ($c.G - $bg) * ($c.G - $bg) + ($c.B - $bb) * ($c.B - $bb))
    if ($d -gt $max) { $max = $d }
  } }
  $out = Neu $W $Hh
  for ($j = 0; $j -lt $Hh; $j++) { for ($i = 0; $i -lt $W; $i++) {
    $c = $b.GetPixel($i, $j)
    $d = [Math]::Sqrt(($c.R - $br) * ($c.R - $br) + ($c.G - $bg) * ($c.G - $bg) + ($c.B - $bb) * ($c.B - $bb))
    # leise Holzmaserung weg (unter 22 %), darüber weich ansteigend
    $a = [Math]::Min(1, [Math]::Max(0, ($d / $max - 0.22) / 0.5))
    if ($a -le 0) { continue }
    if ($farbig) {
      # Farbe ohne Holzanteil zurückrechnen
      $R = [Math]::Min(255, [Math]::Max(0, $br + ($c.R - $br) / $a))
      $G = [Math]::Min(255, [Math]::Max(0, $bg + ($c.G - $bg) / $a))
      $Bl = [Math]::Min(255, [Math]::Max(0, $bb + ($c.B - $bb) / $a))
      $out.SetPixel($i, $j, [System.Drawing.Color]::FromArgb([int]($a * 255), [int]$R, [int]$G, [int]$Bl))
    } else {
      # nur helle Teile (Symbol) zählen, dunkle Schatten nicht
      $lum = 0.3 * $c.R + 0.59 * $c.G + 0.11 * $c.B; $lb = 0.3 * $br + 0.59 * $bg + 0.11 * $bb
      if ($lum -le $lb) { continue }
      $out.SetPixel($i, $j, [System.Drawing.Color]::FromArgb([int]($a * 255), 255, 255, 255))
    }
  } }
  $out.Save((Join-Path $ziel "reiter-$name.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $out.Dispose(); $b.Dispose()
}
Freistellen "pfad" 21 622 26 27 $false
Freistellen "trick" 104 623 24 26 $false
Freistellen "online" 198 621 27 30 $false

$bild.Dispose()
Write-Output "fertig: $ziel"
