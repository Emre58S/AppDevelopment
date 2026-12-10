// Datei: game/curve-throw.ts — Wurf mit Drall (vorerst nur Test-Level „Hinterhof“)
//
// Gegenstand greifen, im Kreis drehen = Drall, hochschnippen = werfen.
// Im Uhrzeigersinn gedreht biegt der Flug nach rechts, sonst nach links.
// Rein und ohne React; Bildschirm-Koordinaten (y nach unten), Zeit in ms.

/** Ab so viel Drehung (Umdrehungen) gibt es Drall. */
const MIN_TURNS = 0.75;
/** Ab so viel Drehung ist der Drall voll. */
const FULL_TURNS = 3;
/** So lange nach dem letzten Kreisen (ms) bleibt der Drall voll … */
const SPIN_HOLD = 300;
/** … und so lange (ms) verfliegt er dann ganz: Wer kreist, kurz pausiert und gerade
 *  wirft, bekommt keine Kurve. Der Gegenstand dreht sich nur, solange man kreist. */
const SPIN_FADE = 300;
/** Der Schnipp ist höchstens das letzte Stück dieser Dauer (ms). */
const FLICK_WINDOW = 250;
/** So lange still vor dem Loslassen (ms) = kein Schnipp. */
const REST = 140;
/** Langsamer losgelassen (px/s nach oben) = kein Wurf. */
export const MIN_FLICK = 350;
/** Voller Drall versetzt die Landung um so viel (Welt-Einheiten, ≈ eine Tonne). */
export const CURVE_REACH = 1.28;
/** Mit Bogen-Wurf (JUICE_CURVE_ARC): so weit buchtet die Bahn bei vollem Drall aus (Landung bleibt am Ziel). */
export const CURVE_ARC_REACH = 2.6;
/** Seitentempo beim Ankommen höchstens so viel (Einheiten/s): Kurze Flüge buchten weniger aus, sonst schießt der Ball seitlich weg. */
export const CURVE_ARRIVE_SPEED = 3.5;
/** Drall lenkt (JUICE_SPIN_STEERS): voller Drall versetzt die Landung um so viel (Welt-Einheiten) in Drallrichtung. */
export const CURVE_STEER_REACH = 1.45;
/** Nach der Ankunft verliert der Ball sein Seitentempo (pro Sekunde, exponentiell), er fällt dann fast gerade. */
export const CURVE_AFTER_DAMP = 10;

type Sample = { x: number; y: number; t: number };
export type Swirl = { samples: Sample[]; turn: number; turnedAt: number };

export function createSwirl(x: number, y: number, t: number): Swirl {
  return { samples: [{ x, y, t }], turn: 0, turnedAt: t };
}

/** Neue Fingerposition: Drehwinkel der Bewegung aufsummieren. */
export function addSample(swirl: Swirl, x: number, y: number, t: number) {
  const { samples } = swirl;
  const last = samples[samples.length - 1];
  if (Math.hypot(x - last.x, y - last.y) < 6) return;
  const before = samples[samples.length - 2];
  if (before) {
    const ax = last.x - before.x;
    const ay = last.y - before.y;
    const bx = x - last.x;
    const by = y - last.y;
    const angle = Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
    // Kehrtwenden (hin und her) sind kein Kreisen
    if (Math.abs(angle) < 2) {
      if (t - swirl.turnedAt > SPIN_HOLD) swirl.turn = 0;
      swirl.turn += angle;
      if (Math.abs(angle) > 0.12) swirl.turnedAt = t;
    }
  }
  samples.push({ x, y, t });
  if (samples.length > 40) samples.shift();
}

/** Drall −1 … 1 (+ = im Uhrzeigersinn = Kurve nach rechts), 0 = keiner. Er schwächt sich
 *  ab, sobald das Kreisen aufhört, und ist nach SPIN_HOLD + SPIN_FADE ms ganz weg. */
export function curveOf(swirl: Swirl, now: number): number {
  const turns = Math.abs(swirl.turn) / (Math.PI * 2);
  const idle = now - swirl.turnedAt;
  if (turns < MIN_TURNS || idle >= SPIN_HOLD + SPIN_FADE) return 0;
  const fade = idle <= SPIN_HOLD ? 1 : 1 - (idle - SPIN_HOLD) / SPIN_FADE;
  return Math.sign(swirl.turn) * Math.min(turns / FULL_TURNS, 1) * fade;
}

/** Der Schnipp: das letzte Stück, in dem der Finger nach oben lief, mit Tempo
 *  `vy` (px/s, nach oben negativ) beim Loslassen zur Zeit `now`. Selbst gerechnet:
 *  Das Tempo der Geste ist nicht auf jedem Gerät verlässlich. */
export function flickSegment(swirl: Swirl, now: number): { dx: number; dy: number; vy: number } {
  const { samples } = swirl;
  const end = samples[samples.length - 1];
  let i = samples.length - 1;
  while (i > 0 && samples[i - 1].y > samples[i].y && end.t - samples[i - 1].t <= FLICK_WINDOW) i--;
  const dx = end.x - samples[i].x;
  const dy = end.y - samples[i].y;
  const ms = Math.max(end.t - samples[i].t, 16);
  return { dx, dy, vy: now - end.t > REST ? 0 : (dy / ms) * 1000 };
}

/* ── Bogen-Wurf (JUICE_CURVE_BELL): Ausbuchtung skaliert mit der Flugzeit, läuft am Ziel aus ── */

/** Ausbuchtung bei vollem Drall (Welt-Einheiten) für einen Flug von `BOW_REF_T` Sekunden. */
const BOW_MAX = 0.8;
const BOW_REF_T = 0.7;
/** Kurze Flüge bekommen weniger, lange etwas mehr Bogen (Faktor-Grenzen). */
const BOW_MIN_K = 0.4;
const BOW_MAX_K = 1.3;
/** Anteil „Banane“ (startet seitlich, biegt ein) gegenüber „Glocke“ (startet gerade, buchtet aus, läuft gerade aus). */
const BOW_BANANA = 0.35;

/** Größte seitliche Abweichung von der Geraden (Welt-Einheiten, mit Vorzeichen: Drall + = Ausbuchtung links). */
export function bowSize(curve: number, flightT: number): number {
  const k = Math.min(Math.max(flightT / BOW_REF_T, BOW_MIN_K), BOW_MAX_K);
  return -curve * BOW_MAX * k;
}

/** Seitentempo beim Abwurf, damit der Bogen stimmt. */
export function bowStartVx(curve: number, flightT: number): number {
  return (bowSize(curve, flightT) * BOW_BANANA * Math.PI) / flightT;
}

/** Seitliche Beschleunigung nach `t` Sekunden Flug (0 nach der Flugzeit). */
export function bowAccel(curve: number, flightT: number, t: number): number {
  if (t >= flightT) return 0;
  const B = bowSize(curve, flightT);
  const w = (Math.PI * t) / flightT;
  const k = Math.PI / flightT;
  // Abweichung d(t) = B · (BANANA·sin(w) + (1−BANANA)·sin²(w)); hier die 2. Ableitung
  return B * (-BOW_BANANA * k * k * Math.sin(w) + (1 - BOW_BANANA) * 2 * k * k * Math.cos(2 * w));
}

/** Seitlich in Drallrichtung geschnippt = mehr Drall (bis ×1,5); dagegen oder gerade = unverändert. */
export function spinBoost(curve: number, flickDx: number, flickDy: number): number {
  if (!curve || flickDy >= 0) return curve;
  const tilt = flickDx / -flickDy; // + = nach rechts
  if (Math.sign(tilt) !== Math.sign(curve)) return curve;
  return curve * (1 + 0.5 * Math.min(Math.abs(tilt) / 0.6, 1));
}
