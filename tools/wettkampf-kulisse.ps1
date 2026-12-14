# Hintergrund der Ansicht „Wettkampf“: die Kulisse der Online-Hauptseite, aber die verschwommenen Stellen (dort
# liegen auf der Hauptseite die Karten) neu gemalt: Himmel, Low-Poly-Büsche am Horizont, Wiese – mit weichem Rand.
# Aufruf: powershell -ExecutionPolicy Bypass -File tools/wettkampf-kulisse.ps1
Add-Type -AssemblyName System.Drawing
$src = New-Object System.Drawing.Bitmap "$pwd\assets\online\entwurf\kulisse.jpg"
$W = $src.Width; $H = $src.Height
$fill = New-Object System.Drawing.Bitmap $W, $H
$g = [System.Drawing.Graphics]::FromImage($fill)
$g.SmoothingMode = 'AntiAlias'
function Rgb($r, $gr, $b) { [System.Drawing.Color]::FromArgb($r, $gr, $b) }

# Himmel: Farbe je Zeile aus dem sauberen Himmel darüber weiterführen
$sky = $src.GetPixel(378, 400)
$g.Clear($sky)
$fade = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.Point 0, 420), (New-Object System.Drawing.Point 0, 720), $sky, (Rgb 207 230 236)
$g.FillRectangle($fade, 0, 420, $W, 320)
# Büsche am Horizont: facettierte Kuppen in drei Grüntönen
$rand = New-Object System.Random 7
$greens = (Rgb 112 170 62), (Rgb 134 188 70), (Rgb 152 201 78)
for ($i = 0; $i -lt 11; $i++) {
  $cx = 40 + $i * 70 + $rand.Next(-14, 14); $cy = 700 + $rand.Next(-16, 22); $r = 58 + $rand.Next(0, 34)
  $pts = New-Object System.Collections.Generic.List[System.Drawing.PointF]
  for ($k = 0; $k -lt 9; $k++) { $a = $k * 2 * [math]::PI / 9; $pts.Add((New-Object System.Drawing.PointF ([single]($cx + $r * [math]::Cos($a))), ([single]($cy + $r * 0.85 * [math]::Sin($a))))) }
  $c = $greens[$i % 3]
  for ($k = 0; $k -lt 9; $k++) {
    $f = 1 + 0.12 * [math]::Cos($k * 2 * [math]::PI / 9 - 3.9)
    $br = New-Object System.Drawing.SolidBrush (Rgb ([math]::Min(255, [int]($c.R * $f))) ([math]::Min(255, [int]($c.G * $f))) ([math]::Min(255, [int]($c.B * $f))))
    $g.FillPolygon($br, [System.Drawing.PointF[]]@((New-Object System.Drawing.PointF ([single]$cx), ([single]$cy)), $pts[$k], $pts[($k + 1) % 9]))
  }
}
# Wiese: große, ruhige Dreiecksflächen wie auf der Karte
function Meadow($y, $d) {
  $stops = @(@(735, 186, 204, 92), @(1100, 184, 203, 90), @(1300, 161, 188, 77), @(1744, 153, 183, 72))
  $i = 0; while ($i -lt $stops.Count - 2 -and $y -gt $stops[$i + 1][0]) { $i++ }
  $u = $stops[$i]; $v = $stops[$i + 1]; $t = [math]::Max(0, [math]::Min(1, ($y - $u[0]) / ($v[0] - $u[0])))
  Rgb ([int]($u[1] + ($v[1] - $u[1]) * $t + $d)) ([int]($u[2] + ($v[2] - $u[2]) * $t + $d)) ([int]($u[3] + ($v[3] - $u[3]) * $t + $d))
}
for ($y = 735; $y -lt $H; $y += 4) { $g.FillRectangle((New-Object System.Drawing.SolidBrush (Meadow $y 0)), 0, $y, $W, 4) }
$cell = 130
$grid = @{}
for ($j = 0; $j -le 8; $j++) { for ($i = 0; $i -le 7; $i++) { $grid["$i,$j"] = New-Object System.Drawing.PointF ([single]($i * $cell - 60 + $rand.Next(-40, 40))), ([single](760 + $j * $cell + $(if ($j -eq 0) { 0 } else { $rand.Next(-40, 40) }))) } }
for ($j = 0; $j -lt 8; $j++) { for ($i = 0; $i -lt 7; $i++) {
  $g.FillPolygon((New-Object System.Drawing.SolidBrush (Meadow $grid["$i,$j"].Y $rand.Next(-4, 5))), [System.Drawing.PointF[]]@($grid["$i,$j"], $grid["$($i+1),$j"], $grid["$i,$($j+1)"]))
  $g.FillPolygon((New-Object System.Drawing.SolidBrush (Meadow $grid["$($i+1),$($j+1)"].Y $rand.Next(-4, 5))), [System.Drawing.PointF[]]@($grid["$($i+1),$j"], $grid["$($i+1),$($j+1)"], $grid["$i,$($j+1)"]))
} }
$g.Dispose()

# In die Kulisse überblenden (nur die verschwommene Mitte)
$x0 = 34; $x1 = 724; $y0 = 440; $y1 = 1744; $soft = 44.0
for ($y = $y0; $y -lt $y1; $y++) {
  for ($x = $x0; $x -lt $x1; $x++) {
    $edge = [math]::Min([math]::Min($x - $x0, $x1 - 1 - $x), ($y - $y0))
    $a = [math]::Min(1.0, $edge / $soft)
    $n = $fill.GetPixel($x, $y); $c = $src.GetPixel($x, $y)
    $src.SetPixel($x, $y, [System.Drawing.Color]::FromArgb([int]($c.R + ($n.R - $c.R) * $a), [int]($c.G + ($n.G - $c.G) * $a), [int]($c.B + ($n.B - $c.B) * $a)))
  }
}
# Über die Übergänge: Tannen, Büsche mit Blüten und Steine im selben Kantenstil
$g = [System.Drawing.Graphics]::FromImage($src)
$g.SmoothingMode = 'AntiAlias'
function Pt($x, $y) { New-Object System.Drawing.PointF ([single]$x), ([single]$y) }
function Poly($color, $pts) { $g.FillPolygon((New-Object System.Drawing.SolidBrush $color), [System.Drawing.PointF[]]$pts) }
function Pine($cx, $base, $h, $w) {
  Poly (Rgb 112 74 46) @((Pt ($cx - 9) ($base - 40)), (Pt ($cx + 9) ($base - 40)), (Pt ($cx + 11) $base), (Pt ($cx - 11) $base))
  for ($k = 0; $k -lt 3; $k++) {
    $top = $base - $h + $k * $h * 0.23; $bot = $base - $h * 0.62 + $k * $h * 0.25; $half = $w * (0.32 + $k * 0.09)
    Poly (Rgb 112 162 72) @((Pt $cx $top), (Pt $cx ($bot + 14)), (Pt ($cx - $half) $bot))
    Poly (Rgb 76 124 54) @((Pt $cx $top), (Pt ($cx + $half) $bot), (Pt $cx ($bot + 14)))
  }
}
function Blob($cx, $cy, $r, $base) {
  $pts = @(); for ($k = 0; $k -lt 9; $k++) { $a = $k * 2 * [math]::PI / 9 - 0.3; $pts += (Pt ($cx + $r * [math]::Cos($a)) ($cy + $r * 0.8 * [math]::Sin($a))) }
  for ($k = 0; $k -lt 9; $k++) {
    $f = 1 + 0.16 * [math]::Cos($k * 2 * [math]::PI / 9 - 4.0)
    Poly (Rgb ([math]::Min(255, [int]($base.R * $f))) ([math]::Min(255, [int]($base.G * $f))) ([math]::Min(255, [int]($base.B * $f)))) @((Pt $cx $cy), $pts[$k], $pts[($k + 1) % 9])
  }
}
function Flower($cx, $cy, $r) {
  for ($k = 0; $k -lt 5; $k++) { $a = $k * 2 * [math]::PI / 5; $g.FillEllipse((New-Object System.Drawing.SolidBrush (Rgb 246 170 190)), [single]($cx + $r * [math]::Cos($a) - $r * 0.7), [single]($cy + $r * [math]::Sin($a) - $r * 0.7), [single]($r * 1.4), [single]($r * 1.4)) }
  $g.FillEllipse((New-Object System.Drawing.SolidBrush (Rgb 255 205 70)), [single]($cx - $r * 0.6), [single]($cy - $r * 0.6), [single]($r * 1.2), [single]($r * 1.2))
}
Pine 46 790 440 150
Pine 716 770 420 140
Blob 66 786 46 (Rgb 104 158 60)
Blob 700 778 52 (Rgb 128 180 68)
Flower 686 764 9
Flower 724 786 8
# Sandweg unten rechts mit Steinen
Poly (Rgb 226 188 128) @((Pt 756 1330), (Pt 668 1372), (Pt 560 1470), (Pt 470 1560), (Pt 520 1744), (Pt 756 1744))
Poly (Rgb 234 199 140) @((Pt 756 1330), (Pt 668 1372), (Pt 640 1500), (Pt 756 1520))
foreach ($st in @(@(690, 1452, 34), @(628, 1540, 30), @(716, 1565, 26), @(668, 1652, 32))) { Blob $st[0] $st[1] $st[2] (Rgb 176 170 160) }
# Blumenbusch unten links
Blob 40 1512 92 (Rgb 94 150 58)
Blob 138 1548 60 (Rgb 112 168 62)
foreach ($f in @(@(30, 1470), @(92, 1494), @(52, 1552), @(130, 1530), @(12, 1520), @(160, 1568))) { Flower $f[0] $f[1] 11 }
Blob 728 1180 34 (Rgb 176 170 160)
Blob 26 1330 30 (Rgb 176 170 160)
$g.Dispose()
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
$p = New-Object System.Drawing.Imaging.EncoderParameters 1
$p.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]90)
$src.Save("$pwd\assets\online\wettkampf\kulisse.jpg", $enc, $p)
Write-Output "fertig"
