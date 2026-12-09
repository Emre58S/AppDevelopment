import { expect, test } from "@jest/globals";

import { WORLDS } from "../campaign";
import { BAKED_SIGNS, PATH_BOXES, PATH_ORDER, pathPoint, stonePoint } from "../path-layout";

test("Pfad-Bilder: die fünf gezeichneten Schilder jeder gezeigten Welt haben einen Platz", () => {
  for (const index of PATH_ORDER) {
    const world = WORLDS.find((w) => w.index === index);
    expect(world).toBeDefined();
    for (let i = 0; i < BAKED_SIGNS; i++) expect(pathPoint(index, i)).toBeDefined();
    expect(pathPoint(index, BAKED_SIGNS)).toBeUndefined();
  }
});

test("Pfad-Bilder: Steine nur zu den ersten fünf Stationen", () => {
  expect(stonePoint(1, 4)).toBeDefined();
  expect(stonePoint(1, 5)).toBeUndefined();
});

test("Pfad-Bilder: Welten liegen lückenlos übereinander", () => {
  for (let i = 1; i < PATH_BOXES.length; i++) {
    expect(PATH_BOXES[i].top).toBe(PATH_BOXES[i - 1].top + PATH_BOXES[i - 1].height);
  }
});
