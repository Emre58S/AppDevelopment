import { describe, expect, test } from "@jest/globals";

import { addSample, bowAccel, bowSize, bowStartVx, createSwirl, curveOf, flickSegment, spinBoost } from "../curve-throw";

/** Kreist `turns`-mal um (200, 600); direction 1 = im Uhrzeigersinn (y nach unten). */
function circle(turns: number, direction: 1 | -1) {
  const steps = Math.round(turns * 24);
  const swirl = createSwirl(240, 600, 0);
  for (let i = 1; i <= steps; i++) {
    const a = (direction * i * Math.PI) / 12;
    addSample(swirl, 200 + 40 * Math.cos(a), 600 + 40 * Math.sin(a), i * 16);
  }
  return { swirl, now: steps * 16 };
}

describe("Wurf mit Drall", () => {
  test("gerader Schnipp hat keinen Drall", () => {
    const swirl = createSwirl(200, 700, 0);
    for (let i = 1; i <= 8; i++) addSample(swirl, 200 + i * 5, 700 - i * 25, i * 16);
    expect(curveOf(swirl, 128)).toBe(0);
    expect(flickSegment(swirl, 130)).toEqual({ dx: 40, dy: -200, vy: -1562.5 });
    // lange still gehalten: kein Wurf
    expect(flickSegment(swirl, 600).vy).toBe(0);
  });

  test("Kreisen im Uhrzeigersinn biegt nach rechts, andersherum nach links", () => {
    const right = circle(3.5, 1);
    const left = circle(3.5, -1);
    expect(curveOf(right.swirl, right.now)).toBe(1);
    expect(curveOf(left.swirl, left.now)).toBe(-1);
  });

  test("eine halbe Runde reicht nicht, und der Drall verfliegt", () => {
    const half = circle(0.5, 1);
    expect(curveOf(half.swirl, half.now)).toBe(0);
    const full = circle(3.5, 1);
    expect(curveOf(full.swirl, full.now + 2000)).toBe(0);
  });

  test("kreisen, kurz pausieren, gerade werfen: kein Drall mehr", () => {
    const c = circle(3.5, 1);
    // gleich nach dem Kreisen (Schnipp im Schwung): voller Drall
    expect(curveOf(c.swirl, c.now + 150)).toBe(1);
    // mitten im Ausklingen: schwächer, aber nicht null
    const fading = curveOf(c.swirl, c.now + 450);
    expect(fading).toBeGreaterThan(0);
    expect(fading).toBeLessThan(1);
    // nach einer Denkpause: gerader Wurf bleibt gerade
    expect(curveOf(c.swirl, c.now + 700)).toBe(0);
  });

  test("Bogen: kommt am Ziel an, skaliert mit der Flugzeit, links/rechts spiegelbildlich", () => {
    const fly = (c: number, T: number) => {
      let x = 0;
      let v = bowStartVx(c, T);
      let peak = 0;
      const h = 1 / 240;
      for (let t = 0; t < T; t += h) {
        v += bowAccel(c, T, t) * h;
        x += v * h;
        if (Math.abs(x) > Math.abs(peak)) peak = x;
      }
      return { x, peak };
    };
    for (const T of [0.4, 0.7, 1.2]) {
      const r = fly(1, T);
      expect(Math.abs(r.x)).toBeLessThan(0.03);
      expect(Math.abs(r.peak)).toBeGreaterThan(0.2);
      const l = fly(-1, T);
      expect(l.peak).toBeCloseTo(-r.peak, 5);
    }
    expect(Math.abs(bowSize(1, 0.4))).toBeLessThan(Math.abs(bowSize(1, 1.2)));
    expect(fly(0.5, 0.7).peak).toBeCloseTo(fly(1, 0.7).peak / 2, 5);
  });

  test("Seitlich in Drallrichtung schnippen gibt mehr Drall", () => {
    expect(spinBoost(0.6, 0, -200)).toBe(0.6);
    expect(spinBoost(0.6, 120, -200)).toBeCloseTo(0.9, 5);
    expect(spinBoost(0.6, 400, -200)).toBeCloseTo(0.9, 5);
    expect(spinBoost(0.6, -120, -200)).toBe(0.6);
    expect(spinBoost(-0.6, -120, -200)).toBeCloseTo(-0.9, 5);
    expect(spinBoost(0, 120, -200)).toBe(0);
  });
});

import { driftShot } from "../logic";

describe("Drall lenkt", () => {
  const xs = [-2, 0, 2];
  const shot = { x: 0.8, depth: 0, binIndex: null, rimIndex: null, perfect: false, strength: 0.7 };
  test("rechts neben der Tonne + Linksdrall = rein, ohne Drall daneben", () => {
    expect(driftShot(shot, 0, xs).binIndex).toBe(null);
    expect(driftShot(shot, -0.8, xs).binIndex).toBe(1);
    expect(driftShot(shot, -0.8, xs).perfect).toBe(true);
    expect(driftShot(shot, 0.3, xs).binIndex).toBe(null);
  });
});
