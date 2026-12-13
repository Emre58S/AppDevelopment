# Datei: tools/pfad-schilder.ps1 — Pfad mit Holzschildern statt Steinen (Nutzer, 13.12.)
#
# Aufruf: powershell -ExecutionPolicy Bypass -File tools/pfad-schilder.ps1 <schild.jpg> <karten-ordner> <ausgabe-ordner> <steine.txt>
#   schild.jpg   Entwurf des Holzschilds (heller Hintergrund)  → schild.png (freigestellt, 360 breit)
#   karten-ordner  karte-1.jpg … karte-8.jpg (1008 breit, mit Steinen)  → dieselben Namen ohne Steine
#   steine.txt   je Zeile „x y“ der Steine in Karten-Einheiten (1000 breit), z. B. aus der bisherigen game/path-layout.ts
# Steine werden aus dem umgebenden Sand aufgefüllt (Laplace) und bekommen die Sand-Struktur einer Spender-Stelle daneben.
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
    var orig = (int[])img.Clone();
    Prepare(orig, w, h, c, rx, ry);
    // zwei Durchgänge: erst alle Flächen als Sperre für Spender merken, dann füllen
    for (int pass = 0; pass < 2; pass++)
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
      if (pass == 0) {
        for (int y = 0; y < rh; y++) for (int x = 0; x < rw; x++) if (m[y * rw + x]) forbid[(y + y0) * w + x + x0] = true;
        continue;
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
      // Sand-Struktur (Nutzer, 13.12.: Flecken wirkten verschwommen): Feinheiten aus einer Spender-Stelle daneben
      // übernehmen (Spender minus sein Weichbild), die Laplace-Farbe bleibt die Grundfarbe.
      var det = Donor(orig, w, h, c, e, x0, y0, rw, rh, m, ch, rx, ry);
      for (int y = 0; y < rh; y++)
        for (int x = 0; x < rw; x++) {
          int i = y * rw + x; if (!m[i]) continue;
          if (det != null) for (int k = 0; k < 3; k++) ch[k][i] += det[k][i];
          double g = det != null ? 0 : (rnd.NextDouble() - 0.5) * 2 * grain;
          int r = Math.Max(0, Math.Min(255, (int)(ch[0][i] + g))), gg = Math.Max(0, Math.Min(255, (int)(ch[1][i] + g))), b = Math.Max(0, Math.Min(255, (int)(ch[2][i] + g)));
          img[(y + y0) * w + x + x0] = (255 << 24) | (r << 16) | (gg << 8) | b;
        }
    }
  }

  /// Spender: eine Verschiebung je Stein, unter der die ganze Fläche auf Weg-Sand liegt (Farbe des Weichbilds nah an
  /// der Füllfarbe, keine frühere Steinstelle) – so gibt es weder Nähte noch Felsen, Gras oder Zäune im Spender.
  /// Liefert die Feinheiten (Spender minus sein Weichbild) je Kanal, oder null (dann bleibt die glatte Füllung).
  static short[][] detail; static byte[][] soft; static bool[] forbid;
  public static string Found = "";
  const int RB = 6, STEP = 12, REACH = 520;
  static void Prepare(int[] orig, int w, int h, double[] c, double rx, double ry) {
    detail = new short[3][]; soft = new byte[3][];
    for (int k = 0; k < 3; k++) {
      var v = new int[w * h]; int sh = 16 - 8 * k;
      for (int i = 0; i < v.Length; i++) v[i] = (orig[i] >> sh) & 255;
      // Kastenmittel: erst waagerecht, dann senkrecht
      var t = new int[w * h];
      for (int y = 0; y < h; y++) { int s = 0, n = 0; for (int x = -RB; x < w; x++) { if (x + RB < w) { s += v[y * w + x + RB]; n++; } if (x - RB - 1 >= 0) { s -= v[y * w + x - RB - 1]; n--; } if (x >= 0) t[y * w + x] = s * 64 / n; } }
      var b = new byte[w * h]; var d = new short[w * h];
      for (int x = 0; x < w; x++) { long s = 0; int n = 0; for (int y = -RB; y < h; y++) { if (y + RB < h) { s += t[(y + RB) * w + x]; n++; } if (y - RB - 1 >= 0) { s -= t[(y - RB - 1) * w + x]; n--; } if (y >= 0) { int bl = (int)(s / n / 64); b[y * w + x] = (byte)bl; d[y * w + x] = (short)(v[y * w + x] - bl); } } }
      soft[k] = b; detail[k] = d;
    }
    forbid = new bool[w * h];
  }
  static double[][] Donor(int[] orig, int w, int h, double[] c, int e, int x0, int y0, int rw, int rh, bool[] m, double[][] fill, double rx, double ry) {
    // Füllfarbe (Mittel) und Rahmen der Maske
    double mr = 0, mg = 0, mb = 0; int mn = 0, mx0 = rw, my0 = rh, mx1 = 0, my1 = 0;
    for (int y = 0; y < rh; y++)
      for (int x = 0; x < rw; x++) {
        int i = y * rw + x; if (!m[i]) continue;
        mr += fill[0][i]; mg += fill[1][i]; mb += fill[2][i]; mn++;
        mx0 = Math.Min(mx0, x); my0 = Math.Min(my0, y); mx1 = Math.Max(mx1, x + 1); my1 = Math.Max(my1, y + 1);
      }
    if (mn == 0) return null;
    mr /= mn; mg /= mn; mb /= mn;
    // „schlecht“ im Umkreis: frühere Steinstelle oder kein Sand (Weichbild-Farbe weit weg) – als Integralbild
    int ax = Math.Max(0, x0 + mx0 - REACH), ay = Math.Max(0, y0 + my0 - REACH);
    int bx = Math.Min(w, x0 + mx1 + REACH), by = Math.Min(h, y0 + my1 + REACH);
    int W = bx - ax, H = by - ay;
    var bad = new bool[W * H];
    for (int y = 0; y < H; y++)
      for (int x = 0; x < W; x++) {
        int g = (ay + y) * w + ax + x;
        double dr = soft[0][g] - mr, dg = soft[1][g] - mg, db = soft[2][g] - mb;
        bad[y * W + x] = forbid[g] || dr * dr + dg * dg + db * db > 48 * 48;
      }
    // Stichproben der Maske (jeder 3. Punkt): nur sie müssen im Spender auf Sand liegen
    var sx = new System.Collections.Generic.List<int>(); var sy = new System.Collections.Generic.List<int>();
    for (int y = 0; y < rh; y += 3) for (int x = 0; x < rw; x += 3) if (m[y * rw + x]) { sx.Add(x); sy.Add(y); }
    double best = double.MaxValue; int bo = 0, bp = 0; bool found = false;
    for (int oy = -REACH; oy <= REACH; oy += STEP)
      for (int ox = -REACH; ox <= REACH; ox += STEP) {
        if (Math.Abs(ox) < rx && Math.Abs(oy) < ry) continue;
        int qx0 = x0 + mx0 + ox - ax, qy0 = y0 + my0 + oy - ay, qx1 = x0 + mx1 + ox - ax, qy1 = y0 + my1 + oy - ay;
        if (qx0 < 0 || qy0 < 0 || qx1 > W || qy1 > H) continue;
        int nb = 0, lim = sx.Count * 2 / 5;
        for (int s = 0; s < sx.Count && nb <= lim; s++) if (bad[(y0 + sy[s] + oy - ay) * W + x0 + sx[s] + ox - ax]) nb++;
        if (nb > lim) continue;
        double diff = 0; int n = 0;
        for (int s = 0; s < sx.Count; s++) {
          int i = sy[s] * rw + sx[s];
          int g = (y0 + sy[s] + oy) * w + x0 + sx[s] + ox;
          for (int k = 0; k < 3; k++) diff += Math.Abs(soft[k][g] - fill[k][i]);
          n++;
        }
        double score = diff / Math.Max(1, 3 * n) + 60.0 * nb / Math.Max(1, sx.Count) + 0.01 * Math.Sqrt(ox * ox + oy * oy);
        if (score < best) { best = score; bo = ox; bp = oy; found = true; }
      }
    Found += found ? "+" : "-";
    if (!found) return null;
    var res = new double[3][]; for (int k = 0; k < 3; k++) res[k] = new double[rw * rh];
    for (int y = 0; y < rh; y++)
      for (int x = 0; x < rw; x++) {
        int i = y * rw + x; if (!m[i]) continue;
        int g = (y0 + y + bp) * w + x0 + x + bo;
        // kein Sand unter diesem Punkt des Spenders: hier glatt lassen
        if (bad[(y0 + y + bp - ay) * W + x0 + x + bo - ax]) continue;
        for (int k = 0; k < 3; k++) res[k][i] = Math.Max(-18, Math.Min(18, (double)detail[k][g]));
      }
    return res;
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
"fertig: {0} Steine, Spender: {1}" -f ($cs.Count / 2), [Pfad]::Found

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
