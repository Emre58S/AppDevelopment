# Datei: tools/welten-sechs.ps1 — die sechs Pfad-Welten 1:1 aus der Vorlage des Nutzers (15.12.: „diese Welten 1 zu 1
# mit unseren Tonnen nachbauen“). Quelle: tools/entwurf/welten/sechs-welten.png (2 × 3 Bilder, von schmutzig nach sauber).
# Je Bild: ausschneiden, die gemalten Tonnen entfernen (der Boden darunter wird gespiegelt und zur Ferne hin gestaucht
# hochgezogen, Ränder weich) – dort stehen im Spiel die 3D-Tonnen. Oben Himmel verlängert, seitlich gespiegelt, unten der unterste Bodenstreifen wiederholt,
# dann 2× vergrößert. Ergebnis: assets/welten/weltN.jpg; Maße im Spiel: components/game/world-scene.tsx (WORLD_SCENES).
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
        // Büschel bleiben aufrecht (Spiegeln nach unten stellte sie auf den Kopf); Nahtstelle über 24 Zeilen weich
        int t = y - top - h, tile = t / mirror, ty = t % mirror;
        int bx = tile % 2 == 0 ? w - 1 - x : x;
        var c = px[bx, h - mirror + ty];
        if (ty < 24) {
          // vorige Kachel (bzw. Bild) über die Naht gespiegelt fortgesetzt und ausgeblendet
          var prev = px[(tile - 1) % 2 == 0 ? w - 1 - x : x, h - 1 - ty];
          c = Mix(prev, c, ty / 24.0);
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
}
"@
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
$p = New-Object System.Drawing.Imaging.EncoderParameters 1
$p.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]88)
$src = New-Object System.Drawing.Bitmap "$pwd\tools\entwurf\welten\sechs-welten.png"
New-Item -ItemType Directory -Force "$pwd\assets\welten" | Out-Null

# Bilder 386 × 630 (ohne runde Ecken); gemalte Tonnen bei x 58–335, Oberkante/Unterkante je Reihe
$xs = @(9, 413, 816); $ys = @(9, 657)
$binTop = @(402, 364); $binBottom = @(521, 483)
$i = 1
foreach ($row in 0, 1) { foreach ($ox in $xs) {
  $px = [Welt]::Cut($src, $ox, $ys[$row], 386, 630)
  [Welt]::RemoveBins($px, 28, $binTop[$row] - 8, 366, $binBottom[$row] + 12, 8)
  $big = [Welt]::Scale([Welt]::Extend($px, 260, 300, 150, 120, 60), 2)
  $big.Save("$pwd\assets\welten\welt$i.jpg", $enc, $p)
  $i++
} }
Write-Output "fertig"
