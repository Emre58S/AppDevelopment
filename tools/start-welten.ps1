# Startschirm-Hintergründe je Fortschritt: assets/start/welt-0.jpg (alles vermüllt) … welt-5.jpg (fast sauber).
# Stufe 6 (alle Welten geschafft) ist das unveränderte assets/start/hintergrund.png.
# Je geschaffter Welt wird der Himmel blauer, die Wiese grüner und es liegt weniger Müll herum.
# Der Müll ist im Low-Poly-Stil gezeichnet (facettierte Flächen mit dunkler Kontur, wie tools/online-icons.ps1)
# und liegt nur dort, wo keine Knöpfe darüberliegen. Titel und Recycling-Zeichen bleiben farbig.
# Aufruf: powershell -ExecutionPolicy Bypass -File tools/start-welten.ps1
param([string]$Src = "assets/start/hintergrund.png", [string]$Out = "assets/start")
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System; using System.Drawing; using System.Drawing.Drawing2D; using System.Drawing.Imaging; using System.Collections.Generic;
using System.Runtime.InteropServices;

public class Welten {
  static readonly Color Ink = Color.FromArgb(0x33, 0x31, 0x3F);
  static int Cl(double v) { return (int)Math.Max(0, Math.Min(255, Math.Round(v))); }
  static Color Sh(Color c, double f) { return Color.FromArgb(c.A, Cl(c.R * f), Cl(c.G * f), Cl(c.B * f)); }

  /// Farben verschmutzen: Himmel grau, Wiese fahl-braun, alles etwas matter; Titel bleibt
  public static void Grade(Bitmap bmp, double g) {
    var r = new Rectangle(0, 0, bmp.Width, bmp.Height);
    var d = bmp.LockBits(r, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
    var px = new byte[d.Stride * bmp.Height]; Marshal.Copy(d.Scan0, px, 0, px.Length);
    int W = bmp.Width, H = bmp.Height;
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
      int i = y * d.Stride + x * 4; double B = px[i], G = px[i + 1], R = px[i + 2];
      double L = 0.3 * R + 0.59 * G + 0.11 * B;
      // Titel „Dunk the Junk!“ samt Recycling-Zeichen: weiß oder kräftiges Titelgrün im Titelbereich
      bool titleBox = x > 160 && x < 1020 && y > 420 && y < 1080;
      if (titleBox && ((Math.Min(R, Math.Min(G, B)) > 228) || (G > R + 55 && G > B + 45 && R < 120 && G > 110))) continue;
      double nr = R, ng = G, nb = B;
      if (B > R + 25 && B >= G) {            // Himmel/Wasser → bedeckt
        double t = 0.9 * g; double grey = L * 0.9 + 28;
        nr = R + (grey + 4 - R) * t; ng = G + (grey + 4 - G) * t; nb = B + (grey + 10 - B) * t;
      } else if (G > R && G > B + 12) {      // Wiese, Laub → fahl, olivbraun
        double t = 0.78 * g;
        nr = R + (L * 1.05 + 30 - R) * t; ng = G + (L * 0.98 + 12 - G) * t; nb = B + (L * 0.62 - B) * t;
      }
      double m = 0.3 * nr + 0.59 * ng + 0.11 * nb, ds = 0.45 * g, dk = 1 - 0.18 * g;
      px[i + 2] = (byte)Cl((nr + (m - nr) * ds) * dk); px[i + 1] = (byte)Cl((ng + (m - ng) * ds) * dk); px[i] = (byte)Cl((nb + (m - nb) * ds) * dk);
    }
    Marshal.Copy(px, 0, d.Scan0, px.Length); bmp.UnlockBits(d);
  }

  Graphics gr; public Welten(Bitmap b) { gr = Graphics.FromImage(b); gr.SmoothingMode = SmoothingMode.AntiAlias; }

  static PointF[] Pts(double[] xy, double ox, double oy, double s) {
    var p = new PointF[xy.Length / 2]; for (int i = 0; i < p.Length; i++) p[i] = new PointF((float)(ox + xy[2 * i] * s), (float)(oy + xy[2 * i + 1] * s)); return p;
  }
  /// facettierte Fläche (Fächer vom Schwerpunkt, Licht oben links) mit Kontur
  public void Facets(double[] xy, double ox, double oy, double s, Color c) {
    var p = Pts(xy, ox, oy, s); float cx = 0, cy = 0; foreach (var q in p) { cx += q.X; cy += q.Y; } cx /= p.Length; cy /= p.Length;
    using (var pen = new Pen(Ink, (float)(5 * s))) { pen.LineJoin = LineJoin.Round; gr.DrawPolygon(pen, p); }
    for (int i = 0; i < p.Length; i++) {
      var a = p[i]; var b = p[(i + 1) % p.Length]; var m = new PointF((a.X + b.X) / 2, (a.Y + b.Y) / 2);
      double an = Math.Atan2(m.Y - cy, m.X - cx), f = 1 + 0.2 * Math.Cos(an - Math.Atan2(-1, -1.1));
      using (var br = new SolidBrush(Sh(c, f + 0.03))) gr.FillPolygon(br, new[] { new PointF(cx, cy), a, m });
      using (var br = new SolidBrush(Sh(c, f - 0.03))) gr.FillPolygon(br, new[] { new PointF(cx, cy), m, b });
    }
  }
  public void Shadow(double x, double y, double w, double h) {
    using (var br = new SolidBrush(Color.FromArgb(70, 20, 25, 10))) gr.FillEllipse(br, (float)(x - w / 2), (float)(y - h / 2), (float)w, (float)h);
  }
  static double[] Ngon(double rx, double ry, int n, double rot) {
    var r = new double[2 * n]; for (int i = 0; i < n; i++) { double a = rot + i * 2 * Math.PI / n; r[2 * i] = rx * Math.Cos(a); r[2 * i + 1] = ry * Math.Sin(a); } return r;
  }
  /// Müll-Teile, (x, y) = Fußpunkt auf dem Boden, s = Größe
  public void Item(string kind, double x, double y, double s, double rot) {
    switch (kind) {
      case "sack":
        Shadow(x, y, 120 * s, 26 * s);
        Facets(new double[] { -50, 0, -58, -40, -36, -78, 0, -90, 34, -80, 56, -42, 50, 0 }, x, y, s, Color.FromArgb(52, 55, 64));
        Facets(new double[] { -12, -88, 12, -88, 18, -108, 0, -100, -18, -108 }, x, y, s, Color.FromArgb(52, 55, 64));
        break;
      case "dose":
        Shadow(x, y, 80 * s, 18 * s);
        Facets(new double[] { -36, -4, 30, -14, 34, -40, -32, -30 }, x, y, s, Color.FromArgb(214, 58, 52));
        Facets(Ngon(7, 14, 7, 0), x + 36 * s, y - 27 * s, s, Color.FromArgb(205, 210, 216));
        break;
      case "flasche":
        Shadow(x, y, 120 * s, 20 * s);
        Facets(new double[] { -54, -6, 26, -10, 40, -22, 40, -30, 26, -40, -54, -36 }, x, y, s, Color.FromArgb(180, 214, 236));
        Facets(new double[] { 40, -22, 56, -22, 56, -32, 40, -32 }, x, y, s, Color.FromArgb(52, 110, 200));
        break;
      case "papier":
        Shadow(x, y, 60 * s, 14 * s);
        Facets(Ngon(26, 22, 7, rot), x, y - 20 * s, s, Color.FromArgb(240, 240, 236));
        break;
      case "karton":
        Shadow(x, y, 120 * s, 22 * s);
        Facets(new double[] { -52, 0, 20, 0, 20, -56, -52, -56 }, x, y, s, Color.FromArgb(196, 150, 96));
        Facets(new double[] { 20, 0, 50, -14, 50, -68, 20, -56 }, x, y, s, Color.FromArgb(160, 118, 72));
        Facets(new double[] { -52, -56, 20, -56, 50, -68, -22, -68 }, x, y, s, Color.FromArgb(214, 172, 116));
        Facets(new double[] { -52, -56, -22, -68, -40, -92 }, x, y, s, Color.FromArgb(214, 172, 116));
        break;
    }
  }
}
"@

$base = [System.Drawing.Bitmap]::FromFile((Resolve-Path $Src))
# Müll: sichtbar nur außerhalb der Knöpfe (Pfad/Online/Regal decken x 50–1050, y 1250–2150; Tagesmission unten rechts).
# Reihenfolge = Reihenfolge des Verschwindens (die ersten bleiben am längsten liegen).
$items = @(
  @("sack", 1120, 1240, 1.0, 0), @("karton", 110, 1215, 0.9, 0), @("dose", 560, 1215, 0.8, 0.3),
  @("flasche", 1100, 1650, 0.85, 0), @("papier", 760, 1205, 0.9, 0.5), @("sack", 40, 2510, 1.1, 0),
  @("dose", 1110, 2010, 0.8, 0), @("papier", 330, 1225, 0.8, 1.1), @("karton", 1110, 1420, 0.8, 0),
  @("flasche", 900, 1230, 0.8, 0), @("papier", 1120, 2180, 0.8, 2), @("dose", 220, 1238, 0.75, 0.6),
  @("papier", 1000, 1190, 0.7, 0.2), @("sack", 300, 1150, 0.7, 0), @("flasche", 620, 1150, 0.6, 0),
  @("papier", 470, 1140, 0.6, 1.4), @("dose", 820, 1140, 0.6, 0.2), @("papier", 1130, 1860, 0.75, 0.8),
  @("sack", 1000, 1245, 0.8, 0), @("karton", 1120, 1100, 0.7, 0), @("flasche", 420, 1240, 0.7, 0),
  @("papier", 160, 1100, 0.6, 0.9), @("dose", 690, 1245, 0.7, 1.0), @("sack", 1130, 2350, 0.9, 0)
)
$Ws = [Welten]
for ($k = 0; $k -le 5; $k++) {
  $g = (6 - $k) / 6.0
  $b = [System.Drawing.Bitmap]::new($base.Width, $base.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $gg = [System.Drawing.Graphics]::FromImage($b); $gg.DrawImage($base, 0, 0, $base.Width, $base.Height); $gg.Dispose()
  [Welten]::Grade($b, $g)
  $n = [Math]::Round($items.Count * $g)
  $w = [Welten]::new($b)
  # von hinten nach vorn zeichnen (kleiner y zuerst)
  $items[0..($n - 1)] | Sort-Object { $_[2] } | ForEach-Object { $w.Item($_[0], $_[1], $_[2], $_[3] * 1.5, $_[4]) }
  $enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
  $ep = [System.Drawing.Imaging.EncoderParameters]::new(1); $ep.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::Quality, [long]84)
  $b.Save((Join-Path (Resolve-Path $Out) "welt-$k.jpg"), $enc, $ep); $b.Dispose()
}
Write-Output "fertig"
