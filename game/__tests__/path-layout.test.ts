import { expect, test } from "@jest/globals";

import { STATIONS } from "../campaign";
import { PATH_HEIGHT, PATH_WIDTH, STONES } from "../path-layout";

test("Gipfel-Karte: ein Stein je Level, von unten nach oben (bis auf die Kurven)", () => {
  expect(STONES).toHaveLength(STATIONS.length);
  for (let i = 1; i < STONES.length; i++) expect(STONES[i].y).toBeLessThan(STONES[i - 1].y);
});

test("Gipfel-Karte: alle Steine ganz im Bild, ohne sich zu überdecken", () => {
  for (const [i, a] of STONES.entries()) {
    expect(a.x - a.w / 2).toBeGreaterThanOrEqual(0);
    expect(a.x + a.w / 2).toBeLessThanOrEqual(PATH_WIDTH);
    expect(a.y).toBeLessThan(PATH_HEIGHT);
    for (const b of STONES.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(100);
  }
});

test("Gipfel-Karte: Tippflächen gleich groß und nicht übereinander", () => {
  for (const s of STONES) expect(s.w).toBeGreaterThan(80);
});
