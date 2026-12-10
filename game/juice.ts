// Datei: game/juice.ts
// Schalter für die „Juice“-Tests (siehe JUICE.md). false = altes Verhalten.

/** Trefferstufen mit Ringen/Sternen im Hinterhof-Level (components/game/hit-juice.tsx). */
export const JUICE_HIT_TIERS = true;

/** Zielring an der Tonne, während man den Gegenstand wischt (Hinterhof-Level). */
export const JUICE_AIM_RING = true;

/** Neuer Look im Bereich „Online“ (components/online/online-look.tsx). false = alter Look. */
export const NEW_ONLINE_LOOK = true;

/** Drall = echter Bogen: Der Ball startet seitlich versetzt und biegt in die Tonne hinein (statt daneben). */
export const JUICE_CURVE_ARC = true;

/** Wurf vom Finger aus parallel zur Wischrichtung (Hinterhof): seitlich gezogen heißt seitlich landen, nicht zur Mitte gelenkt. */
export const JUICE_PARALLEL_THROW = true;

/** Bogen-Wurf feiner: Ausbuchtung nach Flugzeit, am Ziel wieder gerade (game/curve-throw.ts, bowAccel). false = Bogen aus 6/6c. */
export const JUICE_CURVE_BELL = false;

/** Drall lenkt wirklich: Der Ball zielt auf den Wischpunkt und wird vom Drall seitlich versetzt (rechts daneben + Linksdrall = rein). Zielring rechnet den Drall mit. false = Bogen landet immer am Wischpunkt. */
export const JUICE_SPIN_STEERS = false;
