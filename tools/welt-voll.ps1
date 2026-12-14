# Datei: tools/welt-voll.ps1 — Level-Hintergründe der Pfad-Welten als ganzes Bild, alle im selben Stil
# (Nutzer, 14.12.: einheitlich, ohne Basketballkorb, Welten zeigen den Weg von verschmutzter zu sauberer Natur).
# Quelle: tools/entwurf/welten/neuN.png (768 × 1376, mit Figma erzeugt, gleiche Vorlage für alle Welten; graue
# Platzhalter-Tonnen geben Lage und Größe vor). Die gemalten Tonnen werden wie in tools/welt1-kulisse.ps1 entfernt
# (Fläche aus dem Boden darunter gespiegelt), unten kommt etwas gespiegelter Boden dazu.
# Ergebnis: assets/start/weltN-voll.jpg; Maße im Spiel: components/game/world-scene.tsx (WORLD_SCENES).
# Aufruf: powershell -ExecutionPolicy Bypass -File tools/welt-voll.ps1
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System; using System.Drawing; using System.Drawing.Imaging;
public static class Fill {
  static int Bounce(int d, int a) { int m = d % (2 * a); return m < a ? m : 2 * a - 1 - m; }
  public static Bitmap Run(Bitmap src, int x0, int y0, int x1, int y1, int above, int below, int blend, int top, int bottom) {
    int w = src.Width, h = src.Height;
    var px = new Color[w, h];
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) px[x, y] = src.GetPixel(x, y);
    // Tonnen weg: obere Hälfte aus den Zeilen darüber gespiegelt, untere aus den Zeilen darunter, Naht überblendet
    int mid = y0 + blend; // fast alles aus dem Boden darunter, nur oben ein kurzer Übergang
    var fill = new Color[w, h];
    for (int y = y0; y < y1; y++) {
      int ya = y0 - 1 - Bounce(y - y0, above), yb = y1 + Bounce(y1 - 1 - y, below);
      double t = Math.Max(0, Math.Min(1, (y - (mid - blend)) / (2.0 * blend)));
      for (int x = x0; x < x1; x++) {
        Color a = px[x, ya], b = px[x, yb];
        fill[x, y] = Color.FromArgb((int)(a.R * (1 - t) + b.R * t), (int)(a.G * (1 - t) + b.G * t), (int)(a.B * (1 - t) + b.B * t));
      }
    }
    // seitlich weich ins Bild übergehen
    for (int y = y0; y < y1; y++) for (int x = x0; x < x1; x++) {
      double e = Math.Min(1.0, Math.Min(x - x0, x1 - 1 - x) / 12.0);
      Color o = px[x, y], f = fill[x, y];
      px[x, y] = Color.FromArgb((int)(o.R + (f.R - o.R) * e), (int)(o.G + (f.G - o.G) * e), (int)(o.B + (f.B - o.B) * e));
    }
    var res = new Bitmap(w, h + top + bottom, PixelFormat.Format24bppRgb);
    for (int y = 0; y < h + top + bottom; y++) {
      int sy = y - top;
      if (sy < 0) sy = 0;                                   // Himmel: oberste Zeile verlängert
      else if (sy >= h) sy = h - 1 - Bounce(sy - h, 300);   // Boden: untere Zeilen gespiegelt
      for (int x = 0; x < w; x++) res.SetPixel(x, y, px[x, sy]);
    }
    return res;
  }
}
"@
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
$p = New-Object System.Drawing.Imaging.EncoderParameters 1
$p.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]86)
# Welt: Rechteck der gemalten Tonnen (x0, y0, x1, y1)
$bins = @{ 1 = @(155, 615, 616, 836); 2 = @(128, 612, 642, 872) }
foreach ($n in 1..2) {
  $r = $bins[$n]
  $src = New-Object System.Drawing.Bitmap "$pwd\tools\entwurf\welten\neu$n.png"
  $res = [Fill]::Run($src, $r[0], $r[1], $r[2], $r[3], 120, 240, 16, 0, 220)
  $res.Save("$pwd\assets\start\welt$n-voll.jpg", $enc, $p)
  Write-Output "welt$n $($res.Width)x$($res.Height)"
}
