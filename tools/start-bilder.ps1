# Bereitet die Startschirm-Bilder auf (Quelle: Low-Poly-Bilder aus dem Figma-Bildgenerator, mit Real-ESRGAN
# vierfach vergrößert, siehe tools/karte.ps1 für den ESRGAN-Aufruf):
#   g0.png … g6.png  → assets/start/garten-0.jpg … garten-6.jpg (Garten je geschaffter Welt, 0 = vermüllt)
#   bins.png         → assets/start/tonne-{gelb,blau,gruen}.png und -deckel.png (Magenta freigestellt)
# Aufruf: powershell -ExecutionPolicy Bypass -File tools/start-bilder.ps1 <ordner mit den vergrößerten Bildern>
param([string]$Hi, [string]$Out = "assets/start")
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices;
public class Key {
  /// Magenta-Hintergrund durchsichtig machen, Farbsaum an den Kanten entfernen
  public static Bitmap Magenta(Bitmap src) {
    var b = new Bitmap(src.Width, src.Height, PixelFormat.Format32bppArgb);
    using (var g = Graphics.FromImage(b)) g.DrawImage(src, 0, 0, src.Width, src.Height);
    var d = b.LockBits(new Rectangle(0, 0, b.Width, b.Height), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
    var p = new byte[d.Stride * b.Height]; Marshal.Copy(d.Scan0, p, 0, p.Length);
    for (int i = 0; i < p.Length; i += 4) {
      double B = p[i], G = p[i + 1], R = p[i + 2];
      // Magenta-Anteil: viel Rot und Blau, wenig Grün
      double m = Math.Min(R, B) - G;
      double a = 1 - Math.Max(0, Math.Min(1, (m - 60) / 90));
      if (a < 1) { double k = Math.Max(0, Math.Min(R, B) - G) * (1 - a); R -= k; B -= k; }
      p[i] = (byte)Math.Max(0, Math.Min(255, B)); p[i + 1] = (byte)G; p[i + 2] = (byte)Math.Max(0, Math.Min(255, R));
      p[i + 3] = (byte)Math.Round(a * 255);
    }
    Marshal.Copy(p, 0, d.Scan0, p.Length); b.UnlockBits(d); return b;
  }
  /// Spalten- und Zeilenbelegung (Alpha) für das Zerteilen
  public static int[] Cols(Bitmap b) { var c = new int[b.Width]; for (int x = 0; x < b.Width; x++) for (int y = 0; y < b.Height; y += 2) if (b.GetPixel(x, y).A > 128) c[x]++; return c; }
}
"@

function Save-Jpg($bmp, $path) {
  $enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
  $ep = [System.Drawing.Imaging.EncoderParameters]::new(1); $ep.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::Quality, [long]86)
  $bmp.Save($path, $enc, $ep)
}
function Resize($img, $w, $h) {
  $b = [System.Drawing.Bitmap]::new($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($b); $g.InterpolationMode = "HighQualityBicubic"; $g.PixelOffsetMode = "HighQuality"; $g.CompositingMode = "SourceCopy"
  $g.DrawImage($img, 0, 0, $w, $h); $g.Dispose(); return $b
}
$outDir = (Resolve-Path $Out).Path

# Gärten: 1170 breit (iPhone in 3-fach), Seitenverhältnis bleibt (der Schirm schneidet links/rechts ab)
for ($k = 0; $k -le 6; $k++) {
  $src = [System.Drawing.Image]::FromFile((Join-Path $Hi "g$k.png"))
  $h = [int][Math]::Round($src.Height * 1170 / $src.Width)
  $b = Resize $src 1170 $h
  Save-Jpg $b (Join-Path $outDir "garten-$k.jpg"); $b.Dispose(); $src.Dispose()
}

# Tonnen: auf 1/2 verkleinern (reicht für ~90 pt Breite in 3-fach), freistellen, in drei Teile schneiden
$src = [System.Drawing.Image]::FromFile((Join-Path $Hi "bins.png"))
$small = Resize $src ([int]($src.Width / 2)) ([int]($src.Height / 2)); $src.Dispose()
$keyed = [Key]::Magenta($small)
$cols = [Key]::Cols($keyed)
$runs = @(); $in = $false; $start = 0
for ($x = 0; $x -lt $cols.Length; $x++) {
  if (-not $in -and $cols[$x] -gt 3) { $in = $true; $start = $x }
  elseif ($in -and $cols[$x] -le 3) { $in = $false; if ($x - $start -gt 60) { $runs += , @($start, $x) } }
}
if ($runs.Count -ne 3) { throw "erwartet 3 Tonnen, gefunden: $($runs.Count)" }
$names = "gelb", "blau", "gruen"
for ($n = 0; $n -lt 3; $n++) {
  $x0 = $runs[$n][0] - 2; $x1 = $runs[$n][1] + 2
  $y0 = $keyed.Height; $y1 = 0
  for ($y = 0; $y -lt $keyed.Height; $y++) { for ($x = $x0; $x -lt $x1; $x += 3) { if ($keyed.GetPixel($x, $y).A -gt 128) { if ($y -lt $y0) { $y0 = $y }; if ($y -gt $y1) { $y1 = $y }; break } } }
  $rect = [System.Drawing.Rectangle]::new($x0, $y0 - 2, $x1 - $x0, $y1 - $y0 + 4)
  $bin = $keyed.Clone($rect, $keyed.PixelFormat)
  $bin.Save((Join-Path $outDir "tonne-$($names[$n]).png"), [System.Drawing.Imaging.ImageFormat]::Png)
  # Deckel: oberer Teil bis zur Kante des Deckels (Zeile, ab der die Tonne wieder breit und hell wird)
  $lidH = [int]($bin.Height * 0.16)
  $lid = $bin.Clone([System.Drawing.Rectangle]::new(0, 0, $bin.Width, $lidH), $bin.PixelFormat)
  $lid.Save((Join-Path $outDir "tonne-$($names[$n])-deckel.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  Write-Output ("tonne-$($names[$n]): " + $bin.Width + " x " + $bin.Height + ", Deckel " + $lidH)
}
