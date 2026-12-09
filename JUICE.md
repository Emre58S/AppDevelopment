# Juice-Tests (testweise, rückgängig machbar)

Alles hier ist ungebucht/uncommittet und rein optisch. Punkte, Sterne, Physik bleiben unverändert.
Zurücksetzen: in `game/juice.ts` den jeweiligen Schalter auf `false` – oder die genannten Stellen entfernen.

## 1. Trefferstufen im Hinterhof-Level
- **Neu:** `components/game/hit-juice.tsx` (Ringe, Sterne, Stufen-Schild), `game/juice.ts` (Schalter).
- **Geändert:** `components/game/trick-round.tsx`
  - Imports von `HitRings`, `hitTier`, `JUICE_HIT_TIERS`
  - State `tier`
  - `succeed(clean, banked, via)` setzt die Stufe (nur wenn `backyard`)
  - Anzeige: `HitRings` statt `HitSign`, wenn Schalter an
- **Texte:** `juice.hit/clean/swish/wow` in `i18n/de.ts` und `i18n/en.ts`.
- **Stufen:** Treffer (mit Berührung) · Sauber (Rand/Deckel, rein) · Swish (ohne Berührung) · Krass (Swish + Kurve/Bande).
- **Rückgängig:** `JUICE_HIT_TIERS = false` → altes grünes „Treffer!“-Schild. Komplett: Datei `hit-juice.tsx` + obige Stellen löschen.

## 2. Wurfgefühl + freundlicher Fehlwurf (gleicher Schalter `JUICE_HIT_TIERS`, nur Hinterhof)
- **Tonne federt stärker bei „Krass“:** `components/game/scene-bus.ts` (Event-Typ `"wow"` ergänzt), `components/game/trash-bin.tsx`
  (`anim.big`, Faktor `k` bei der Feder-Skalierung; ohne `"wow"` verhält sich alles wie vorher).
- **Ton wird mit der Stufe höher:** `trick-round.tsx`, `succeed()` – `sfx("perfect", { rate })`. Ohne Schalter: Rate 1 wie vorher.
- **Fehlwurf:** `MissRing` in `hit-juice.tsx` (grauer, sich verkleinernder Ring; „knapp“ heller und größer),
  State `miss` und zwei `setMiss`-Aufrufe in `handleLand()` (`trick-round.tsx`). Texte „Knapp!“/„Daneben“ gab es schon.
- **Schon vorhanden (nicht geändert):** Streck-/Stauch-Animation des Gegenstands im Flug (`items.tsx`), Deckelschwung der Tonne.
- **Rückgängig:** Schalter `false`, oder `"wow"`-Zweig in `trash-bin.tsx`/`scene-bus.ts` und `MissRing`-Stellen entfernen.

## 3. Zielring beim Wischen (Schalter `JUICE_AIM_RING` in `game/juice.ts`, nur Hinterhof)
- **Neu:** `AimRing` / `AimGrade` in `components/game/hit-juice.tsx`.
- **Geändert:** `components/game/trick-round.tsx` – Imports (`adaptiveIdeal`, `flickShot`, `AimRing`), State `aimRing`,
  Funktion `updateAimRing` (rechnet mit `flickShot` aus der aktuellen Wischbewegung, **ohne** das Lernen in `input.flicks` zu verändern),
  Aufruf in `move`, Zurücksetzen in `drop`, Anzeige neben `MissRing`.
- **Stufen:** grau = ginge in eine andere Tonne / an den Rand · weiß = Zieltonne · gold dick = Mitte (Swish-Linie).
- **Rückgängig:** `JUICE_AIM_RING = false` (Wurf selbst bleibt unverändert, es ist nur eine Anzeige).

## 4. Test-Level 2 „Hinterhof · Serie“ (Level-ID 98)
10 Würfe hintereinander, jeder Gegenstand in „seine“ Tonne (grün/blau/gelb), Serien-Anzeige ab 2 Treffern in Folge,
Trefferstufen + Zielring wie im Test-Level 1. Ergebnis: Treffer / 10, Sterne ab 5 / 7 / 9 (nur Anzeige, nichts wird gespeichert).
- **Neu:** `BACKYARD_SERIES` in `game/trick-levels.ts`, Feld `series` im Typ `TrickLevel`; Karte „Hinterhof · Serie“ in `app/trickmodus.tsx`.
- **Geändert:** `app/runde.tsx` (Level 98 auffindbar), `components/game/backyard-hud.tsx` (Props `total`, `streak`),
  `components/game/trick-round.tsx` (`series`, `seriesRef`, `targetIdx` statt `level.target`, `seriesHit`, `endOrNext`,
  Ergebnis-Zeilen), i18n `juice.series.*`, `juice.throws`, `juice.streak`, `world.backyardSeries` (de/en).
- **Zielring in der Serie:** verrät nicht, welche Tonne richtig ist (weiß = irgendeine Tonne, gold = Mitte, grau = daneben).
- **Rückgängig:** Karte in `trickmodus.tsx` und `BACKYARD_SERIES`-Zeile in `runde.tsx` entfernen → Level ist nicht mehr erreichbar;
  der Rest ist ohne `series` im Level wirkungslos (Level 1 und alle anderen verhalten sich wie vorher).

## 5. Neuer Look für „Online“ (Schalter `NEW_ONLINE_LOOK` in `game/juice.ts`)
Wiese als Hintergrund (`assets/book/hintergrund.png`), Holzschild als Überschrift (`assets/pfad/sign-plaque.png`), dicke Reiter
(gewählt = Gold) und dicke Creme-Karten mit Kante unten und farbigem Symbol-Feld. Keine neuen Bilder.
- **Neu:** `components/online/online-look.tsx` (`OnlineFrame`, `OnlineTabs`, `OnlinePanel`, `ModeCard`),
  `components/ui/outlined-text.tsx` (Schrift mit Kontur; `app/kampagne.tsx` hat noch eine eigene Kopie, unverändert).
- **Geändert:** `app/online.tsx` – Funktion `Frame` (neuer Rahmen oder bisheriger `HubScreen`), `Row` = `ModeCard`/`ModeRow`,
  Reiter `OnlineTabs`/`Segmented`, Freunde/Rangliste in `OnlinePanel`. Das Auswahlblatt („Zufallsgegner · Freund“) ist unverändert.
- **Rückgängig:** `NEW_ONLINE_LOOK = false` → alter Look, nichts sonst betroffen.
