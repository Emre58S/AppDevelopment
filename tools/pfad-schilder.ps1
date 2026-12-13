# Datei: tools/pfad-schilder.ps1 — Pfad mit Holzschildern statt Steinen (Nutzer, 13.12.)
#
# Aufruf: powershell -ExecutionPolicy Bypass -File tools/pfad-schilder.ps1 <schild.jpg> <karten-ordner> <ausgabe-ordner> <steine.txt>
#   schild.jpg   Entwurf des Holzschilds (heller Hintergrund)  → schild.png (freigestellt, 360 breit)
#   karten-ordner  karte-1.jpg … karte-8.jpg (1008 breit, mit Steinen)  → dieselben Namen ohne Steine
#   steine.txt   je Zeile „x y“ der Steine in Karten-Einheiten (1000 breit), z. B. aus der bisherigen game/path-layout.ts
# Steine werden als Ellipse aus dem umgebenden Sand aufgefüllt (Laplace, mit feiner Körnung).
param([string]$Sign, [string]$Maps, [string]$Out, [string]$StoneList)
Add-Type -AssemblyName System.Drawing
$regal = Get-Content -Raw (Join-Path $PSScriptRoot "regal-bilder.ps1")
$code = [regex]::Match($regal, '(?s)-TypeDefinition @"\r?\n(.*?)\r?\n"@').Groups[1].Value
$pfad = @"
public static class Pfad {
  static int R(int c) { return (c >> 16) & 255; }
  static int G(int c) { return (c >> 8) & 255; }
  static int B(int c) { return c & 255; }
  /// Heller, grauer Hintergrund (auch der weiche Schatten) von den Rändern her weg.
  public static Bitmap Key(int[] a, int w, int h) {
    var bg = new bool[w * h]; var q = new Queue<int>();
    Func<int, bool> isBg = p => { int mx = Math.Max(R(p), Math.Max(G(p), B(p))), mn = Math.Min(R(p), Math.Min(G(p), B(p))); return mx - mn < 18 && mx > 168; };
    for (int x = 0; x < w; x++) { q.Enqueue(x); q.Enqueue((h - 1) * w + x); }
    for (int y = 0; y < h; y++) { q.Enqueue(y * w); q.Enqueue(y * w + w - 1); }
    foreach (int i in q) bg[i] = true;
    while (q.Count > 0) {
      int i = q.Dequeue(); int x = i % w, y = i / w;
      int[] nx = { x - 1, x + 1, x, x }; int[] ny = { y, y, y - 1, y + 1 };
      for (int k = 0; k < 4; k++) {
        if (nx[k] < 0 || ny[k] < 0 || nx[k] >= w || ny[k] >= h) continue;
        int j = ny[k] * w + nx[k];
        if (!bg[j] && isBg(a[j])) { bg[j] = true; q.Enqueue(j); }
      }
    }
    var res = new int[w * h];
    for (int y = 0; y < h; y++)
      for (int x = 0; x < w; x++) {
        int i = y * w + x;
        if (bg[i]) continue;
        int nb = 0;
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
          int xx = x + dx, yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < w && yy < h && bg[yy * w + xx]) nb++;
        }
        int al = nb == 0 ? 255 : Math.Max(70, 255 - nb * 28);
        res[i] = (al << 24) | (a[i] & 0xFFFFFF);
      }
    return Regal.Write(res, w, h);
  }

  /// Steine füllen: Fläche = graue (wenig gesättigte) Pixel, die von der Mitte aus zusammenhängen, mindestens die
  /// Grund-Ellipse (0,7 · rx, ry), höchstens die Ellipse rx, ry; um 5 Punkte erweitert. Gefüllt aus dem Rand, mit Körnung.
  public static void Ellipses(int[] img, int w, int h, double[] c, double rx, double ry, int iters, double grain) {
    var rnd = new Random(11);
    for (int e = 0; e < c.Length; e += 2) {
      int x0 = (int)(c[e] - rx) - 8, x1 = (int)(c[e] + rx) + 9, y0 = (int)(c[e + 1] - ry) - 8, y1 = (int)(c[e + 1] + ry) + 9;
      x0 = Math.Max(1, x0); y0 = Math.Max(1, y0); x1 = Math.Min(w - 1, x1); y1 = Math.Min(h - 1, y1);
      int rw = x1 - x0, rh = y1 - y0;
      var m = new bool[rw * rh];
      var ch = new double[3][]; for (int k = 0; k < 3; k++) ch[k] = new double[rw * rh];
      Func<int, int, double> el = (x, y) => { double dx = (x + x0 - c[e]) / rx, dy = (y + y0 - c[e + 1]) / ry; return dx * dx + dy * dy; };
      Func<int, int, double> core = (x, y) => { double dx = (x + x0 - c[e]) / (rx * 0.7), dy = (y + y0 - c[e + 1]) / (ry * 0.7); return dx * dx + dy * dy; };
      Func<int, bool> gray = p => Math.Max(R(p), Math.Max(G(p), B(p))) - Math.Min(R(p), Math.Min(G(p), B(p))) < 42;
      var stone = new bool[rw * rh];
      var q = new Queue<int>();
      for (int y = 0; y < rh; y++)
        for (int x = 0; x < rw; x++) {
          int p = img[(y + y0) * w + x + x0];
          ch[0][y * rw + x] = R(p); ch[1][y * rw + x] = G(p); ch[2][y * rw + x] = B(p);
          if (core(x, y) <= 1) { stone[y * rw + x] = true; q.Enqueue(y * rw + x); }
        }
      while (q.Count > 0) {
        int i = q.Dequeue(); int x = i % rw, y = i / rw;
        int[] nx = { x - 1, x + 1, x, x }; int[] ny = { y, y, y - 1, y + 1 };
        for (int k = 0; k < 4; k++) {
          if (nx[k] < 0 || ny[k] < 0 || nx[k] >= rw || ny[k] >= rh) continue;
          int j = ny[k] * rw + nx[k];
          if (!stone[j] && el(nx[k], ny[k]) <= 1 && gray(img[(ny[k] + y0) * w + nx[k] + x0])) { stone[j] = true; q.Enqueue(j); }
        }
      }
      // um 5 Punkte erweitern (weicher Rand, Schatten des Steins)
      for (int y = 1; y < rh - 1; y++)
        for (int x = 1; x < rw - 1; x++) {
          bool near = false;
          for (int dy = -5; dy <= 5 && !near; dy++)
            for (int dx = -5; dx <= 5 && !near; dx++) {
              int xx = x + dx, yy = y + dy;
              if (xx >= 0 && yy >= 0 && xx < rw && yy < rh && dx * dx + dy * dy <= 25 && stone[yy * rw + xx]) near = true;
            }
          m[y * rw + x] = near;
        }
      double sr = 0, sg = 0, sb = 0; int n = 0;
      for (int y = 1; y < rh - 1; y++)
        for (int x = 1; x < rw - 1; x++)
          if (!m[y * rw + x] && (m[y * rw + x - 1] || m[y * rw + x + 1] || m[(y - 1) * rw + x] || m[(y + 1) * rw + x])) { sr += ch[0][y * rw + x]; sg += ch[1][y * rw + x]; sb += ch[2][y * rw + x]; n++; }
      if (n == 0) n = 1;
      for (int i = 0; i < m.Length; i++) if (m[i]) { ch[0][i] = sr / n; ch[1][i] = sg / n; ch[2][i] = sb / n; }
      for (int it = 0; it < iters; it++)
        for (int y = 1; y < rh - 1; y++)
          for (int x = 1; x < rw - 1; x++) {
            int i = y * rw + x; if (!m[i]) continue;
            for (int k = 0; k < 3; k++) { var a = ch[k]; a[i] += 1.9 * ((a[i - 1] + a[i + 1] + a[i - rw] + a[i + rw]) / 4 - a[i]); }
          }
      for (int y = 0; y < rh; y++)
        for (int x = 0; x < rw; x++) {
          int i = y * rw + x; if (!m[i]) continue;
          double g = (rnd.NextDouble() - 0.5) * 2 * grain;
          int r = Math.Max(0, Math.Min(255, (int)(ch[0][i] + g))), gg = Math.Max(0, Math.Min(255, (int)(ch[1][i] + g))), b = Math.Max(0, Math.Min(255, (int)(ch[2][i] + g)));
          img[(y + y0) * w + x + x0] = (255 << 24) | (r << 16) | (gg << 8) | b;
        }
    }
  }
}
"@
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition ($code + "`n" + $pfad)
$png = [System.Drawing.Imaging.ImageFormat]::Png
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
$ep = [System.Drawing.Imaging.EncoderParameters]::new(1)
$ep.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::Quality, [long]86)

# ── Schild freistellen und auf den Inhalt zuschneiden ──
$sb = [System.Drawing.Bitmap]::FromFile((Resolve-Path $Sign).Path)
$keyed = [Pfad]::Key([Regal]::Read($sb), $sb.Width, $sb.Height)
$px = [Regal]::Read($keyed)
$minX = $keyed.Width; $minY = $keyed.Height; $maxX = 0; $maxY = 0
for ($y = 0; $y -lt $keyed.Height; $y += 2) {
  for ($x = 0; $x -lt $keyed.Width; $x += 2) {
    if ((($px[$y * $keyed.Width + $x] -shr 24) -band 255) -gt 100) {
      if ($x -lt $minX) { $minX = $x }; if ($x -gt $maxX) { $maxX = $x }; if ($y -lt $minY) { $minY = $y }; if ($y -gt $maxY) { $maxY = $y }
    }
  }
}
$cw = $maxX - $minX + 4; $chh = $maxY - $minY + 4
$tw = 360; $th = [int]($chh * $tw / $cw)
$signBmp = [System.Drawing.Bitmap]::new($tw, $th)
$g = [System.Drawing.Graphics]::FromImage($signBmp); $g.InterpolationMode = "HighQualityBicubic"; $g.PixelOffsetMode = "Half"
$g.DrawImage($keyed, [System.Drawing.Rectangle]::new(0, 0, $tw, $th), [System.Drawing.Rectangle]::new($minX - 2, $minY - 2, $cw, $chh), [System.Drawing.GraphicsUnit]::Pixel)
$g.Dispose()
$signBmp.Save((Join-Path $Out "schild.png"), $png)
"schild.png {0}x{1} (Ausschnitt {2},{3} {4}x{5})" -f $tw, $th, $minX, $minY, $cw, $chh

# ── Steine aus der Karte nehmen ──
$tiles = 1..8 | ForEach-Object { [System.Drawing.Bitmap]::FromFile((Resolve-Path (Join-Path $Maps "karte-$_.jpg")).Path) }
$TW = $tiles[0].Width; $TH = ($tiles | Measure-Object -Property Height -Sum).Sum
$all = [System.Drawing.Bitmap]::new($TW, $TH)
$g = [System.Drawing.Graphics]::FromImage($all); $yy = 0
foreach ($t in $tiles) { $g.DrawImageUnscaled($t, 0, $yy); $yy += $t.Height }
$g.Dispose()
$img = [Regal]::Read($all)
$f = $TW / 1000.0
$cs = New-Object System.Collections.Generic.List[double]
foreach ($l in Get-Content $StoneList) { $q = $l.Trim() -split "\s+"; if ($q.Length -ge 2) { $cs.Add([double]$q[0] * $f); $cs.Add([double]$q[1] * $f) } }
[Pfad]::Ellipses($img, $TW, $TH, $cs.ToArray(), 92, 50, 1500, 5)
$clean = [Regal]::Write($img, $TW, $TH)
$yy = 0; $i = 1
foreach ($t in $tiles) {
  $part = $clean.Clone([System.Drawing.Rectangle]::new(0, $yy, $TW, $t.Height), $clean.PixelFormat)
  $part.Save((Join-Path $Out "karte-$i.jpg"), $enc, $ep)
  $yy += $t.Height; $i++
}
"fertig: {0} Steine" -f ($cs.Count / 2)

# ── Welt-Schild (hängt oben über dem Pfad): nur das Brett, gerade gerichtet, Mitte in die Breite gezogen ──
# Das Brett steht im Entwurf schräg (rechts höher): Scherung y' = y + SLOPE · x richtet es aus.
$SLOPE = 0.178
$desk = [System.Drawing.Bitmap]::new($cw, $chh + [int]($SLOPE * $cw) + 4)
$g = [System.Drawing.Graphics]::FromImage($desk); $g.InterpolationMode = "HighQualityBicubic"; $g.PixelOffsetMode = "Half"
$g.Transform = [System.Drawing.Drawing2D.Matrix]::new(1, $SLOPE, 0, 1, 0, 0)
$g.DrawImage($keyed, [System.Drawing.Rectangle]::new(0, 0, $cw, $chh), [System.Drawing.Rectangle]::new($minX - 2, $minY - 2, $cw, $chh), [System.Drawing.GraphicsUnit]::Pixel)
$g.Dispose()
# Ober- und Unterkante des Bretts: deckende Zeilen nahe den Enden (5 % und 95 % der Breite)
$dp = [Regal]::Read($desk); $DW = $desk.Width
function Get-Edges([int]$col) {
  $top = -1; $bot = -1
  for ($y = 0; $y -lt $desk.Height; $y++) { if ((($dp[$y * $DW + $col] -shr 24) -band 255) -gt 160) { if ($top -lt 0) { $top = $y }; $bot = $y } }
  return @($top, $bot)
}
$eL = Get-Edges ([int]($cw * 0.05)); $eR = Get-Edges ([int]($cw * 0.95))
$by = [Math]::Min($eL[0], $eR[0]) - 2
# Unterkante: Ende der Planken (der Pfosten darunter gehört nicht dazu) – kleinere der beiden Randkanten
$bb = [Math]::Max($eL[1], $eR[1]) + 2
"Brett: Kanten links {0}..{1}, rechts {2}..{3}" -f $eL[0], $eL[1], $eR[0], $eR[1]
$bx = 0; $bw = $cw; $bh = $bb - $by
$WH = 250; $WW = 760; $s2 = $WH / $bh
$lw = [int](0.30 * $bw); $rw = $bw - [int](0.62 * $bw)
$world = [System.Drawing.Bitmap]::new($WW, $WH)
$g = [System.Drawing.Graphics]::FromImage($world); $g.InterpolationMode = "HighQualityBicubic"; $g.PixelOffsetMode = "Half"
$dl = [int]($lw * $s2); $dr = [int]($rw * $s2)
$g.DrawImage($desk, [System.Drawing.Rectangle]::new(0, 0, $dl, $WH), [System.Drawing.Rectangle]::new($bx, $by, $lw, $bh), [System.Drawing.GraphicsUnit]::Pixel)
$g.DrawImage($desk, [System.Drawing.Rectangle]::new($dl - 1, 0, $WW - $dl - $dr + 2, $WH), [System.Drawing.Rectangle]::new($bx + $lw, $by, [int](0.08 * $bw), $bh), [System.Drawing.GraphicsUnit]::Pixel)
$g.DrawImage($desk, [System.Drawing.Rectangle]::new($WW - $dr, 0, $dr, $WH), [System.Drawing.Rectangle]::new($bx + $bw - $rw, $by, $rw, $bh), [System.Drawing.GraphicsUnit]::Pixel)
$g.Dispose()
$world.Save((Join-Path $Out "welt-schild.png"), $png)
"welt-schild.png {0}x{1}" -f $WW, $WH
