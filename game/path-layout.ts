// Datei: game/path-layout.ts — Lage der Stationen auf den Pfad-Bildern (assets/pfad/weltN.jpg)
//
// Die Bilder entstehen mit tools/path-build.js aus den Quellbildern (756 × 1344). Welt 4 liegt oben,
// Welt 1 unten; bei den unteren Welten sind die obersten FADE Zeilen in der Naht aufgegangen (crop).
// Die Schilder 1–5 jeder Welt sind im Bild gezeichnet („gebacken“): hier steht nur, wo sie sind,
// damit man sie antippen kann. Die Stationen 6 und 7 hat das Bild nicht; sie bekommen eigene
// Schilder im selben Stil (Zeichen `baked: false`).

/** Breite aller Bilder (Bildpunkte). */
export const PATH_WIDTH = 756;

type Point = readonly [number, number];

type WorldImage = {
  /** Oben abgeschnittene Zeilen des Quellbilds. */
  crop: number;
  /** Höhe des fertigen Bilds. */
  height: number;
  /** Mitte des Schildbretts je Station (Quellbild), unten nach oben. */
  signs: readonly Point[];
  /** Mitten der fünf Steine (Quellbild), unten nach oben. */
  stones: readonly Point[];
};

const STONES: readonly Point[] = [[392, 1120], [215, 820], [495, 600], [235, 357], [430, 193]];

const WORLD_IMAGES: Record<number, WorldImage> = {
  1: {
    crop: 110,
    height: 1234,
    signs: [[523, 1038], [97, 740], [605, 520], [143, 288], [355, 122]],
    stones: STONES,
  },
  2: {
    crop: 110,
    height: 1234,
    signs: [[510, 1018], [328, 730], [388, 522], [148, 288], [345, 128]],
    stones: STONES,
  },
  3: {
    crop: 110,
    height: 1234,
    signs: [[292, 995], [125, 708], [388, 515], [158, 268], [325, 142]],
    stones: STONES,
  },
  4: {
    crop: 0,
    height: 1344,
    signs: [[232, 1155], [365, 805], [352, 590], [365, 335], [340, 212]],
    stones: STONES,
  },
};

/** Reihenfolge von oben nach unten. */
export const PATH_ORDER = [4, 3, 2, 1] as const;

/** Wie viele Schilder je Welt im Bild stehen (die ersten); die übrigen sind eigene. */
export const BAKED_SIGNS = 5;

export type PathWorldBox = { index: number; top: number; height: number };

/** Oberkante und Höhe jeder Welt im Pfad (Bildpunkte). */
export const PATH_BOXES: PathWorldBox[] = (() => {
  let top = 0;
  return PATH_ORDER.map((index) => {
    const box = { index, top, height: WORLD_IMAGES[index].height };
    top += box.height;
    return box;
  });
})();

export const PATH_HEIGHT = PATH_BOXES.reduce((sum, b) => sum + b.height, 0);

function place(world: number, p: Point | undefined): { x: number; y: number } | undefined {
  const img = WORLD_IMAGES[world];
  const box = PATH_BOXES.find((b) => b.index === world);
  if (!img || !box || !p) return undefined;
  return { x: p[0], y: box.top + p[1] - img.crop };
}

/** Mitte des Schilds der Station `s` (0-basiert) in Welt `world`, in Pfad-Bildpunkten. */
export function pathPoint(world: number, s: number): { x: number; y: number } | undefined {
  return place(world, WORLD_IMAGES[world]?.signs[s]);
}

/** Stein neben dem Schild der Station `s` (nur bei den Stationen 1–5), in Pfad-Bildpunkten. */
export function stonePoint(world: number, s: number): { x: number; y: number } | undefined {
  return s < BAKED_SIGNS ? place(world, WORLD_IMAGES[world]?.stones[s]) : undefined;
}
