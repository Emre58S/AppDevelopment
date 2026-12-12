// Datei: game/path-layout.ts — Lage der Level auf der Gipfel-Karte
//
// Die Karte ist ein Streifen aus sechs Welt-Bildern (Welt 6 oben), gebaut mit tools/karte.ps1: alle Welten im
// Maßstab von Welt 6 (gleiche Steingröße, gleicher Abstand), Level auf jedem dritten Stein, Weg an den Nähten
// gleich breit. Zerteilt in assets/pfad/karte-N.jpg (1008 breit).
// Nach außen gelten Karten-Einheiten: Breite PATH_WIDTH = Bildschirmbreite.
//
// Auf den Bildern liegen rund 125 Steine; ein Level liegt auf jedem dritten (gleichmäßig je Welt gewählt),
// der Boss auf der Plattform am Schloss. Die übrigen Steine sind nur Bild.

export const PATH_WIDTH = 1000;
/** Höhe je Bildteil von oben nach unten, in Karten-Einheiten. */
export const TILE_HEIGHTS: readonly number[] = [1333, 1333, 1333, 1333, 1333, 1333, 1333, 1333];
export const PATH_HEIGHT = 10664;
/** Oberkante der Welt N (Index = Weltnummer) in Karten-Einheiten. */
export const WORLD_TOPS: readonly number[] = [0, 9073, 6905, 4991, 3157, 1433, 0];

/** Stein auf der Karte: Mitte und Breite in Karten-Einheiten. */
export type Stone = { x: number; y: number; w: number };

/** Breite der Tippfläche (die Steine im Bild sind etwa 90 Bildpunkte breit). */
const STONE_W = 120;

/** Ein Stein je Level, Level 1 (ganz unten) bis Level 40 (Plattform am Schloss): x, y in Karten-Einheiten. */
export const STONES: readonly Stone[] = (
  [
  [530, 10549], [405, 10315], [724, 10122], [457, 9905], [401, 9610], [750, 9383],
  [290, 9197], [384, 8949], [652, 8630], [397, 8261], [685, 7953], [480, 7636],
  [407, 7342], [497, 7082], [560, 6728], [617, 6451], [282, 6180], [625, 5912],
  [341, 5630], [689, 5386], [424, 5134], [625, 4849], [242, 4598], [620, 4326],
  [306, 4063], [692, 3807], [400, 3558], [760, 3246], [258, 3068], [537, 2856],
  [565, 2622], [331, 2336], [732, 2027], [278, 1842], [524, 1558], [636, 1308],
  [236, 1116], [653, 933], [414, 728], [508, 553],
  ] as const
).map(([x, y]) => ({ x, y, w: STONE_W }));
