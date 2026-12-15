# Datei: tools/welten-sechs.ps1 — die sechs Pfad-Welten 1:1 aus der Vorlage des Nutzers (15.12.: „diese Welten 1 zu 1
# mit unseren Tonnen nachbauen“). Quellen: tools/entwurf/welten/hd-welt1–4.jpg und sechs-welten.png (Welt 5/6), von schmutzig nach sauber.
# Je Bild: ausschneiden, die gemalten Tonnen entfernen (der Boden darunter wird gespiegelt und zur Ferne hin gestaucht
# hochgezogen, Ränder weich) – dort stehen im Spiel die 3D-Tonnen. Oben Himmel verlängert, seitlich gespiegelt, unten der unterste Bodenstreifen wiederholt,
# dann 3× vergrößert und geschärft. Ergebnis: assets/welten/weltN.jpg; Maße im Spiel: components/game/world-scene.tsx (WORLD_SCENES).
# Aufruf: powershell -ExecutionPolicy Bypass -File tools/welten-sechs.ps1
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System; using System.Drawing; using System.Drawing.Imaging; using System.Drawing.Drawing2D;
public static class Welt {
  static Color Mix(Color a, Color b, double t) {
    return Color.FromArgb((int)(a.R + (b.R - a.R) * t), (int)(a.G + (b.G - a.G) * t), (int)(a.B + (b.B - a.B) * t));
  }
  static int Bounce(int d, int a) { int m = d % (2 * a); return m < a ? m : 2 * a - 1 - m; }
  // Ausschnitt laden
  public static Color[,] Cut(Bitmap src, int x0, int y0, int w, int h) {
    var px = new Color[w, h];
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) px[x, y] = src.GetPixel(x0 + x, y0 + y);
    return px;
  }
  // Gemalte Tonnen (x0..x1, y0..y1) durch den Boden darunter ersetzen: gespiegelt an der Unterkante, zur Ferne gestaucht
  public static void RemoveBins(Color[,] px, int x0, int y0, int x1, int y1, int feather) {
    int h = px.GetLength(1);
    var copy = (Color[,])px.Clone();
    double k = Math.Min(1.0, (h - 1 - y1) / (double)(y1 - y0));
    for (int y = y0; y < y1; y++) for (int x = x0; x < x1; x++) {
      int sy = Math.Min(h - 1, y1 + (int)((y1 - y) * k));
      int edge = Math.Min(Math.Min(x - x0, x1 - 1 - x) / 3, y - y0);
      double e = Math.Min(1.0, edge / (double)feather);
      px[x, y] = Mix(copy[x, y], copy[x, sy], e);
    }
  }
  public static Bitmap Extend(Color[,] px, int top, int bottom, int mirror, int fade, int side) {
    int w = px.GetLength(0), h = px.GetLength(1);
    // Himmel: mittlere Farbe der obersten Zeilen, nach unten in das Bild übergehend
    int r = 0, g = 0, b = 0, n = 0;
    for (int y = 0; y < 4; y++) for (int x = 0; x < w; x++) { r += px[x, y].R; g += px[x, y].G; b += px[x, y].B; n++; }
    var sky = Color.FromArgb(r / n, g / n, b / n);
    int W = w + 2 * side, H = top + h + bottom;
    var o = new Color[W, H];
    for (int y = 0; y < H; y++) for (int X = 0; X < W; X++) {
      int d = X - side, x = d < 0 ? -1 - d : d >= w ? 2 * w - 1 - d : d; // seitlich gespiegelt
      if (y < top) o[X, y] = Mix(sky, px[x, 0], Math.Max(0.0, 1.0 - (top - y) / (double)fade));
      else if (y < top + h) o[X, y] = px[x, y - top];
      else {
        // Unten: der unterste Bodenstreifen (mirror Zeilen) wiederholt, jede zweite Kachel seitenverkehrt – Steine und
        // Büschel bleiben aufrecht (Spiegeln nach unten stellte sie auf den Kopf); Nahtstelle über 8 Zeilen weich
        int t = y - top - h, tile = t / mirror, ty = t % mirror;
        int bx = tile % 2 == 0 ? w - 1 - x : x;
        var c = px[bx, h - mirror + ty];
        if (ty < 8) {
          // von der letzten Zeile der vorigen Kachel (bzw. des Bildes) her einblenden – nicht spiegeln (Geisterbilder)
          var prev = px[(tile - 1) % 2 == 0 ? w - 1 - x : x, h - 1];
          c = Mix(prev, c, ty / 8.0);
        }
        o[X, y] = c;
      }
    }
    var res = new Bitmap(W, H, PixelFormat.Format24bppRgb);
    for (int y = 0; y < H; y++) for (int X = 0; X < W; X++) res.SetPixel(X, y, o[X, y]);
    return res;
  }
  public static Bitmap Scale(Bitmap src, int f) {
    var res = new Bitmap(src.Width * f, src.Height * f, PixelFormat.Format24bppRgb);
    using (var gr = Graphics.FromImage(res)) {
      gr.InterpolationMode = InterpolationMode.HighQualityBicubic;
      gr.PixelOffsetMode = PixelOffsetMode.HighQuality;
      using (var ia = new ImageAttributes()) {
        ia.SetWrapMode(WrapMode.TileFlipXY);
        gr.DrawImage(src, new Rectangle(0, 0, res.Width, res.Height), 0, 0, src.Width, src.Height, GraphicsUnit.Pixel, ia);
      }
    }
    return res;
  }
  // Nach dem Vergrößern wieder scharf (Nutzer 15.12.: Boden verschwommen): Kuwahara-Filter – jeder Punkt nimmt die
  // Farbe des ruhigsten der vier Nachbarquadrate an; so werden die flachen Low-Poly-Facetten wieder einfarbig mit
  // klaren Kanten (passt zum Stil), danach leicht nachgeschärft
  public static Bitmap Crisp(Bitmap src, int r, double amount) {
    int w = src.Width, h = src.Height;
    var data = src.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
    int stride = data.Stride; var a = new byte[stride * h];
    System.Runtime.InteropServices.Marshal.Copy(data.Scan0, a, 0, a.Length); src.UnlockBits(data);
    var o = new byte[a.Length];
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
      double best = double.MaxValue; double br = 0, bg = 0, bb = 0;
      for (int q = 0; q < 4; q++) {
        int dx0 = (q & 1) == 0 ? -r : 0, dy0 = (q & 2) == 0 ? -r : 0;
        double sr = 0, sg = 0, sb = 0, sl = 0, sl2 = 0; int n = 0;
        for (int dy = dy0; dy <= dy0 + r; dy++) for (int dx = dx0; dx <= dx0 + r; dx++) {
          int xx = Math.Max(0, Math.Min(w - 1, x + dx)), yy = Math.Max(0, Math.Min(h - 1, y + dy));
          int k = yy * stride + xx * 3;
          double B = a[k], G = a[k + 1], R = a[k + 2], l = 0.3 * R + 0.59 * G + 0.11 * B;
          sr += R; sg += G; sb += B; sl += l; sl2 += l * l; n++;
        }
        double v = sl2 / n - (sl / n) * (sl / n);
        if (v < best) { best = v; br = sr / n; bg = sg / n; bb = sb / n; }
      }
      int o3 = y * stride + x * 3;
      o[o3] = (byte)bb; o[o3 + 1] = (byte)bg; o[o3 + 2] = (byte)br;
    }
    // Nachschärfen: Unterschied zum 3×3-Mittel verstärken
    var res = new Bitmap(w, h, PixelFormat.Format24bppRgb);
    var rd = res.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.WriteOnly, PixelFormat.Format24bppRgb);
    var p = new byte[rd.Stride * h];
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) for (int c = 0; c < 3; c++) {
      double m = 0;
      for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++)
        m += o[Math.Max(0, Math.Min(h - 1, y + dy)) * stride + Math.Max(0, Math.Min(w - 1, x + dx)) * 3 + c];
      double v = o[y * stride + x * 3 + c]; v += amount * (v - m / 9);
      p[y * rd.Stride + x * 3 + c] = (byte)Math.Max(0, Math.Min(255, v));
    }
    System.Runtime.InteropServices.Marshal.Copy(p, 0, rd.Scan0, p.Length); res.UnlockBits(rd);
    return res;
  }
}
"@
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
$p = New-Object System.Drawing.Imaging.EncoderParameters 1
$p.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]88)
$src = New-Object System.Drawing.Bitmap "$pwd\tools\entwurf\welten\sechs-welten.png"
New-Item -ItemType Directory -Force "$pwd\assets\welten" | Out-Null

# Welt 1–4: Einzelbilder in voller Größe vom Nutzer (15.12., tools/entwurf/welten/hd-weltN.jpg, 756 × 1344); gemalte
# Tonnen bei x 124–645, Oberkante/Unterkante je Bild. 2× vergrößert, leicht nachgezeichnet.
$hdTop = @(896, 852, 866, 810); $hdBottom = @(1120, 1099, 1105, 1038)
for ($i = 1; $i -le 4; $i++) {
  $hd = New-Object System.Drawing.Bitmap "$pwd\tools\entwurf\welten\hd-welt$i.jpg"
  $px = [Welt]::Cut($hd, 0, 0, 756, 1344)
  [Welt]::RemoveBins($px, 92, $hdTop[$i - 1] - 12, 678, $hdBottom[$i - 1] + 20, 12)
  $big = [Welt]::Crisp([Welt]::Scale([Welt]::Extend($px, 60, 580, 260, 60, 40), 2), 2, 0.4)
  $big.Save("$pwd\assets\welten\welt$i.jpg", $enc, $p)
}

# Welt 5 und 6 aus der Sammel-Vorlage: Bilder 386 × 630 (ohne runde Ecken); gemalte Tonnen bei x 58–335
$xs = @(9, 413, 816); $ys = @(9, 657)
$i = 5
foreach ($ox in $xs[1], $xs[2]) {
  $px = [Welt]::Cut($src, $ox, $ys[1], 386, 630)
  [Welt]::RemoveBins($px, 28, 364 - 8, 366, 483 + 12, 8)
  $big = [Welt]::Crisp([Welt]::Scale([Welt]::Extend($px, 260, 300, 150, 120, 60), 3), 3, 0.6)
  $big.Save("$pwd\assets\welten\welt$i.jpg", $enc, $p)
  $i++
}
Write-Output "fertig"
