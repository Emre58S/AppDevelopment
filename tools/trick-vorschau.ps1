# Datei: tools/trick-vorschau.ps1 — Vorschaubilder der Trick-Orte aus den echten 3D-Szenen (Low-Poly wie im Spiel)
#
# Vorher: Runden im Browser aufnehmen (Expo-Web-Server läuft), z. B.
#   node tools/shot.mjs "http://localhost:8083/runde?mode=trick&level=99" <ordner>/thumb-hof99.png "Los geht's!" 3500 390 844
#   … level=98 → thumb-hof98, parcours&level=5 → thumb-kueche, parcours&level=16 → thumb-schule, parcours&level=17 → thumb-park
# Dann: powershell -ExecutionPolicy Bypass -File tools/trick-vorschau.ps1 <ordner>
# Schneidet je Szene einen Ausschnitt ohne Anzeigen (Kopf, Hinweise) und speichert ihn als 372 × 240 in assets/tricks.
# „Hinterhof · Serie“ ist enger um Korb und Tonnen geschnitten, damit es sich vom Hinterhof unterscheidet.

param([string]$Ordner)
Add-Type -AssemblyName System.Drawing
$ziel = Join-Path (Get-Location).Path "assets/tricks"

# Name im Ordner → Datei in assets/tricks, Ausschnitt (x, y, Breite) im 390 × 844-Bild; Höhe = Breite / 1,55
$teile = @(
  @("hof99", "hinterhof.png", 0, 150, 390),
  @("hof98", "hinterhof-serie.png", 55, 175, 280),
  @("kueche", "kueche.png", 0, 140, 390),
  @("schule", "schulhof.png", 0, 140, 390),
  @("park", "stadtpark.png", 0, 140, 390)
)
foreach ($t in $teile) {
  $quelle = [System.Drawing.Image]::FromFile((Join-Path $Ordner "thumb-$($t[0]).png"))
  $breite = $t[4]; $hoehe = [int]($breite / 1.55)
  $bild = New-Object System.Drawing.Bitmap 372, 240
  $gr = [System.Drawing.Graphics]::FromImage($bild)
  $gr.InterpolationMode = 'HighQualityBicubic'
  $gr.DrawImage($quelle, (New-Object System.Drawing.Rectangle 0, 0, 372, 240), (New-Object System.Drawing.Rectangle $t[2], $t[3], $breite, $hoehe), 'Pixel')
  $gr.Dispose()
  $bild.Save((Join-Path $ziel $t[1]), [System.Drawing.Imaging.ImageFormat]::Png)
  $bild.Dispose(); $quelle.Dispose()
}
Write-Output "fertig: $ziel"
