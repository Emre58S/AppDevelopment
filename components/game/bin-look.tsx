/**
 * Tonnen passend zur gemalten Welt im Pfad (Nutzer, 14.12.): nur Optik – Farbe leicht angepasst
 * und kleine Details (Staub, Stroh, Blumen, Moos). Lage, Größe, Deckel und Physik bleiben gleich.
 * Alle Teile sitzen knapp vor der eingelassenen Front bzw. auf dem Deckel (gleiche Rechnung wie
 * Aufkleber), unten unter der Beschriftung oder oben darüber – nie über dem Schriftzug.
 */
import * as THREE from "three";

import { lowpoly } from "./materials";

export type BinLook = {
  /** Sättigung / Helligkeit der Grundfarbe verschieben. */
  sat: number;
  light: number;
  decor: "dust" | "straw" | "flowers" | "moss";
};

/** Index = Welt im Pfad (0 Müllhalde, 1 Scheune, 2 Blumenwiese, 3 Tannenwald). */
export const BIN_LOOKS: (BinLook | undefined)[] = [
  { sat: -0.14, light: -0.03, decor: "dust" },
  { sat: -0.04, light: 0.01, decor: "straw" },
  { sat: 0.03, light: 0.04, decor: "flowers" },
  { sat: -0.08, light: -0.04, decor: "moss" },
];

export function lookColor(hex: string, look: BinLook | undefined) {
  if (!look) return hex;
  return `#${new THREE.Color(hex).offsetHSL(0, look.sat, look.light).getHexString()}`;
}

const DECAL = (color: string, opacity: number) =>
  new THREE.MeshLambertMaterial({ color, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });

const MAT = {
  mud: DECAL("#7A6142", 0.45),
  dust: DECAL("#A58A64", 0.4),
  straw: lowpoly("#E4C35C"),
  strawDark: lowpoly("#C49A3A"),
  petal: lowpoly("#FFFFFF"),
  petalPink: lowpoly("#FF9EC4"),
  center: lowpoly("#FFC93C"),
  moss: DECAL("#4F7F35", 0.75),
  mossLight: DECAL("#77A84A", 0.7),
};

const GEO = {
  blob: new THREE.CircleGeometry(1, 9),
  straw: new THREE.BoxGeometry(0.34, 0.014, 0.018),
  petal: new THREE.CircleGeometry(0.04, 7),
  center: new THREE.CircleGeometry(0.032, 8),
};

/** Fleck in der Frontebene: [x, y, Breite, Höhe, Drehung]. */
type Spot = [number, number, number, number, number];

/** Spritzstaub unten an der Front – unregelmäßig, nicht symmetrisch (sonst wirkt es wie ein Gesicht). */
const DUST: Spot[] = [
  [-0.24, 0.25, 0.07, 0.03, 0.3],
  [-0.13, 0.27, 0.05, 0.022, -0.2],
  [-0.02, 0.245, 0.08, 0.026, 0.1],
  [0.11, 0.275, 0.04, 0.02, 0.5],
  [0.22, 0.255, 0.06, 0.028, -0.3],
];
const DUST_TOP: Spot[] = [
  [-0.18, 0.31, 0.035, 0.018, 0.2],
  [0.05, 0.3, 0.028, 0.015, -0.4],
  [0.27, 0.32, 0.03, 0.016, 0.1],
];
const MOSS: Spot[] = [
  [-0.25, 0.27, 0.1, 0.05, 0.2],
  [-0.15, 0.25, 0.07, 0.035, -0.1],
  [0.27, 0.28, 0.07, 0.045, -0.3],
];
const MOSS_LIGHT: Spot[] = [
  [-0.22, 0.29, 0.05, 0.03, 0],
  [0.25, 0.3, 0.035, 0.025, 0.2],
];
/** Blumen oben links und rechts: [x, y, Drehung, rosa?] */
const FLOWERS: [number, number, number, boolean][] = [
  [-0.22, 1.02, 0.2, false],
  [0.24, 1.0, -0.4, true],
  [-0.08, 0.27, 0.6, true],
];
/** Strohhalme auf dem Deckel: [x, z, Drehung, dunkel?] */
const STRAWS: [number, number, number, boolean][] = [
  [-0.2, 0.1, 0.5, false],
  [-0.12, 0.18, -0.3, true],
  [0.18, -0.05, 1.2, false],
  [0.28, 0.2, 0.15, true],
  [0.05, -0.25, -0.8, false],
];

function Spots({ spots, mat, z, tilt }: { spots: Spot[]; mat: THREE.Material; z: (y: number) => number; tilt: number }) {
  return spots.map(([x, y, w, h, r]) => (
    <mesh key={`${x},${y}`} geometry={GEO.blob} material={mat} position={[x, y, z(y)]} rotation={[tilt, 0, r]} scale={[w, h, 1]} />
  ));
}

/** Schmuck auf der Front. `z(y)` = Abstand der Frontplatte an Höhe y (wie beim Aufkleber), `tilt` = Neigung. */
export function BinFrontDecor({ look, z, tilt }: { look: BinLook; z: (y: number) => number; tilt: number }) {
  switch (look.decor) {
    case "dust":
      return (
        <>
          <Spots spots={DUST} mat={MAT.mud} z={z} tilt={tilt} />
          <Spots spots={DUST_TOP} mat={MAT.dust} z={z} tilt={tilt} />
        </>
      );
    case "moss":
      return (
        <>
          <Spots spots={MOSS} mat={MAT.moss} z={z} tilt={tilt} />
          <Spots spots={MOSS_LIGHT} mat={MAT.mossLight} z={(y) => z(y) + 0.002} tilt={tilt} />
        </>
      );
    case "flowers":
      return FLOWERS.map(([x, y, r, pink]) => (
        <group key={x} position={[x, y, z(y)]} rotation={[tilt, 0, r]}>
          {[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2;
            return (
              <mesh
                key={i}
                geometry={GEO.petal}
                material={pink ? MAT.petalPink : MAT.petal}
                position={[Math.cos(a) * 0.043, Math.sin(a) * 0.043, 0]}
              />
            );
          })}
          <mesh geometry={GEO.center} material={MAT.center} position={[0, 0, 0.003]} />
        </group>
      ));
    default:
      return null;
  }
}

/** Schmuck auf dem Deckel (Kind der Deckel-Gruppe; `top` = Oberkante). */
export function BinLidDecor({ look, top }: { look: BinLook; top: number }) {
  if (look.decor !== "straw") return null;
  return STRAWS.map(([x, z, r, dark]) => (
    <mesh key={x} geometry={GEO.straw} material={dark ? MAT.strawDark : MAT.straw} position={[x, top + 0.007, z]} rotation={[0, r, 0]} />
  ));
}
