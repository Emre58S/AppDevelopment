// Datei: components/game/backyard.tsx — Kulisse „Hinterhof“ nach dem neuen Low-Poly-Entwurf
//
// Große Steinplatten, brauner Holzzaun, dahinter zwei Häuser, runde Bäume an den
// Seiten und ein Basketballkorb. Reine Deko hinter den Tonnen – nichts davon
// berührt den Wurf. Auf dem Startschirm (painted) steht statt Häusern die gemalte Kulisse aus dem
// Regal-Entwurf hinter dem Zaun (Nutzer, 13.12.: Hintergrund im Stil von Pfad/Online/Regal).

import * as THREE from "three";

import { lowpoly } from "./materials";

const FENCE_Z = -2.5;

export const BACKYARD_SKY = { top: "#1F86E8", horizon: "#6CC1FF" };

const TILE = ["#F7E3C6", "#F1DAB9"];
const JOINT = "#CBAE88";
const WOOD = ["#C98A4B", "#BC7D40"];
const WOOD_DARK = "#9C6331";
const LEAVES = ["#8FCB3C", "#6FB432", "#A9D94B"];

/** Oberer Teil von assets/regal/kulisse.jpg ohne die leere Himmelsmitte (tools/kulisse-hof.ps1), 1122 × 600. */
const PAINTED = require("../../assets/start/kulisse-hof.jpg");
let paintedTexture: THREE.Texture | null = null;
function paintedMap() {
  if (!paintedTexture) {
    // R3F (native) lädt Asset-Module über expo-asset – Modul-ID als „URL“ (wie bin-label-textures.ts)
    paintedTexture = new THREE.TextureLoader().load(PAINTED as unknown as string);
    paintedTexture.colorSpace = THREE.SRGBColorSpace;
  }
  return paintedTexture;
}

/** Gemalte Kulisse hinter dem Zaun; je schmutziger der Hof, desto grauer. Bei z = −7 zeigt der Schirm etwa
 *  y = 1,6 (Zaunkante) bis 6,4 (oberer Rand): die Baumreihe des Bildes steht knapp über dem Zaun, darüber
 *  geht der Himmel in seiner Farbe weiter (oberste Bildzeile ≈ #9DD4EE). */
export function PaintedBackdrop({ dirt }: { dirt: number }) {
  const W = 8.4;
  const H = W * (600 / 1122);
  const BOTTOM = 1.15;
  return (
    <>
      <mesh position={[0, BOTTOM + H / 2, -7]}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial map={paintedMap()} color={mix("#FFFFFF", "#A4A8AC", dirt)} fog={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, BOTTOM + H + 3, -7.05]}>
        <planeGeometry args={[W, 6.4]} />
        <meshBasicMaterial color={mix("#9DD4EE", "#658CA1", dirt)} fog={false} toneMapped={false} />
      </mesh>
    </>
  );
}

const PLANKS = Array.from({ length: 45 }, (_, i) => -8.8 + i * 0.4);

/** Farbe a → b (t = 0 … 1) als Hex-Text (für lowpoly). */
function mix(a: string, b: string, t: number) {
  return t <= 0 ? a : "#" + new THREE.Color(a).lerp(new THREE.Color(b), Math.min(t, 1)).getHexString();
}

/** Farben des Hofs je Verschmutzung (0 = sauber wie im Entwurf, 1 = grau und vermüllt). */
function palette(dirt: number) {
  return {
    tile: [mix(TILE[0], "#A08A6C", dirt), mix(TILE[1], "#968064", dirt)],
    joint: mix(JOINT, "#6E604E", dirt),
    wood: [mix(WOOD[0], "#8C8378", dirt), mix(WOOD[1], "#827970", dirt)],
    woodDark: mix(WOOD_DARK, "#5E574F", dirt),
    leaves: LEAVES.map((c, i) => mix(c, ["#9A9564", "#858156", "#A39E6E"][i], dirt)),
    trunk: mix("#8C5E3C", "#6B5A4A", dirt),
    walls: [mix("#FFF1D6", "#BDB7AC", dirt), mix("#FFD98E", "#B8AE98", dirt)],
    roof: mix("#6E7C93", "#585D66", dirt),
    glass: mix("#6FA8DC", "#7C8890", dirt),
    cloud: mix("#FFFFFF", "#9DA3A8", dirt),
  };
}
type Palette = ReturnType<typeof palette>;

/** Himmel des Hofs je Verschmutzung (Stage). */
export function backyardSky(dirt: number) {
  return { top: mix(BACKYARD_SKY.top, "#7E8A94", dirt), horizon: mix(BACKYARD_SKY.horizon, "#B4BCC2", dirt) };
}

function Floor({ c }: { c: Palette }) {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 7]} material={lowpoly(c.joint)} receiveShadow>
        <planeGeometry args={[30, 19]} />
      </mesh>
      {/* Platten im Verband; die Lücken dazwischen sind die Fugen */}
      {Array.from({ length: 12 }, (_, row) =>
        Array.from({ length: 11 }, (_, col) => (
          <mesh
            key={`${row}-${col}`}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[(col - 5) * 1.5 + (row % 2) * 0.75 - 0.375, 0, -1.75 + row * 1.5]}
            material={lowpoly(c.tile[(row + col) % 2])}
            receiveShadow
          >
            <planeGeometry args={[1.46, 1.46]} />
          </mesh>
        )),
      )}
    </>
  );
}

function Fence({ c, dirt }: { c: Palette; dirt: number }) {
  return (
    <>
      {PLANKS.map((x, i) => {
        // Vermüllt: einzelne Latten schief und abgesackt
        const loose = dirt > 0.3 && (i * 37) % 45 < dirt * 9;
        return (
        <group key={x} position={[x, loose ? -0.12 : 0, FENCE_Z]} rotation={[0, 0, loose ? (i % 2 ? 0.2 : -0.16) : 0]} scale={[1, 1.2, 1]}>
          <mesh position={[0, 0.9, 0]} material={lowpoly(c.wood[i % 2])} castShadow>
            <boxGeometry args={[0.395, 1.8, 0.1]} />
          </mesh>
          {/* spitzes Ende */}
          <mesh position={[0, 1.89, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.27]} material={lowpoly(c.wood[i % 2])}>
            <coneGeometry args={[0.26, 0.18, 4]} />
          </mesh>
        </group>
        );
      })}
      {[0.45, 1.4].map((y) => (
        <mesh key={y} position={[0, y, FENCE_Z + 0.08]} material={lowpoly(c.woodDark)}>
          <boxGeometry args={[18, 0.12, 0.05]} />
        </mesh>
      ))}
    </>
  );
}

function House({ x, wall, c }: { x: number; wall: string; c: Palette }) {
  return (
    <group position={[x, 1.1, -7]} scale={0.62}>
      <mesh position={[0, 1.6, 0]} material={lowpoly(wall)}>
        <boxGeometry args={[2.8, 3.2, 1.6]} />
      </mesh>
      {/* Walmdach */}
      <mesh position={[0, 3.85, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.65]} material={lowpoly(c.roof)}>
        <coneGeometry args={[2.3, 1.3, 4]} />
      </mesh>
      {[-0.65, 0.65].map((wx) => (
        <group key={wx} position={[wx, 2.45, 0.82]}>
          <mesh material={lowpoly("#FFFFFF")}>
            <boxGeometry args={[0.7, 0.8, 0.05]} />
          </mesh>
          <mesh position={[0, 0, 0.03]} material={lowpoly(c.glass)}>
            <boxGeometry args={[0.56, 0.66, 0.02]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Runde Facetten-Krone auf kurzem Stamm. */
function Tree({ x, z, s, c }: { x: number; z: number; s: number; c: Palette }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh position={[0, 0.9, 0]} material={lowpoly(c.trunk)}>
        <cylinderGeometry args={[0.12, 0.18, 1.8, 6]} />
      </mesh>
      {[
        [0, 2.4, 0, 1.0, 0],
        [0.65, 1.95, 0.2, 0.65, 1],
        [-0.6, 2.05, 0.1, 0.7, 2],
        [0.15, 3.15, -0.1, 0.62, 2],
      ].map(([px, py, pz, r, k], i) => (
        <mesh key={i} position={[px, py, pz]} material={lowpoly(c.leaves[k])} castShadow>
          <icosahedronGeometry args={[r, 1]} />
        </mesh>
      ))}
    </group>
  );
}

function Hoop() {
  return (
    <group position={[0, 0, FENCE_Z - 0.35]}>
      <mesh position={[0, 1.5, -0.1]} material={lowpoly("#4A5160")}>
        <cylinderGeometry args={[0.07, 0.07, 3, 8]} />
      </mesh>
      {/* Brett: roter Rand, weiße Fläche, rotes Zielfeld – je 1 cm voreinander */}
      <mesh position={[0, 3.15, 0]} material={lowpoly("#E4572E")}>
        <boxGeometry args={[1.34, 0.94, 0.06]} />
      </mesh>
      <mesh position={[0, 3.15, 0.04]} material={lowpoly("#FFFFFF")}>
        <boxGeometry args={[1.22, 0.82, 0.02]} />
      </mesh>
      <mesh position={[0, 2.98, 0.06]} material={lowpoly("#E4572E")}>
        <boxGeometry args={[0.46, 0.36, 0.01]} />
      </mesh>
      <mesh position={[0, 2.98, 0.07]} material={lowpoly("#FFFFFF")}>
        <boxGeometry args={[0.36, 0.26, 0.01]} />
      </mesh>
      {/* Ring und Netz */}
      <mesh position={[0, 2.8, 0.34]} rotation={[Math.PI / 2, 0, 0]} material={lowpoly("#F26A21")}>
        <torusGeometry args={[0.24, 0.028, 6, 16]} />
      </mesh>
      <mesh position={[0, 2.62, 0.34]}>
        <cylinderGeometry args={[0.23, 0.14, 0.34, 10, 3, true]} />
        <meshBasicMaterial color="#FFFFFF" wireframe />
      </mesh>
    </group>
  );
}

/** Dicke Facetten-Wolke. */
function Cloud({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <group position={[x, y, -10]} scale={s}>
      {[
        [0, 0, 0.6],
        [0.65, -0.12, 0.45],
        [-0.65, -0.14, 0.42],
      ].map(([px, py, r]) => (
        <mesh key={px} position={[px, py, 0]} material={lowpoly(color)}>
          <icosahedronGeometry args={[r, 0]} />
        </mesh>
      ))}
    </group>
  );
}

export function BackyardScene({ dirt = 0, painted = false }: { dirt?: number; painted?: boolean }) {
  const c = palette(dirt);
  const litter = Math.round(dirt * LITTER.length);
  return (
    <>
      <Floor c={c} />
      {/* Baumreihe in der Ferne zwischen den Häusern */}
      {!painted && [-1.5, -0.9, -0.3, 0.35, 0.95, 1.55].map((x, i) => (
        <mesh key={x} position={[x, 1.75 + (i % 2) * 0.18, -6.5]} material={lowpoly(c.leaves[i % 3])}>
          <icosahedronGeometry args={[0.55, 1]} />
        </mesh>
      ))}
      {!painted && <Cloud x={-2.1} y={4.9} s={1} color={c.cloud} />}
      {!painted && <Cloud x={1.9} y={5.5} s={0.75} color={c.cloud} />}
      <Fence c={c} dirt={dirt} />
      <Hoop />
      {!painted && <House x={-2.5} wall={c.walls[0]} c={c} />}
      {!painted && <House x={2.55} wall={c.walls[1]} c={c} />}
      {/* gemalte Kulisse hat eigene Bäume an den Seiten */}
      {!painted && <Tree x={-3} z={-3.4} s={1.05} c={c} />}
      {!painted && <Tree x={3.1} z={-3.6} s={0.95} c={c} />}
      {[-3.1, -2.6, 2.7, 3.2].map((x, i) => (
        <mesh key={x} position={[x, 0.24, FENCE_Z + 0.45]} material={lowpoly(c.leaves[i % 3])} castShadow>
          <icosahedronGeometry args={[0.34, 1]} />
        </mesh>
      ))}
      {LITTER.slice(0, litter).map((l, i) => (
        <Junk key={i} {...l} />
      ))}
    </>
  );
}

/* ── Müll im Hof (Startschirm: je weniger Welten geschafft, desto mehr) ─────────── */

type JunkKind = "bag" | "box" | "tire" | "can" | "bottle" | "paper";
type JunkSpec = { kind: JunkKind; x: number; z: number; r: number; color?: string };

/** Liegt neben, hinter und vor den Tonnen (die stehen bei x = −1,28 / 0 / 1,28, z = 0) – nie darin.
 *  Reihenfolge: zuerst Verschwindendes verteilt, damit jede Stufe gleichmäßig wirkt. */
const LITTER: JunkSpec[] = [
  { kind: "bag", x: -2.35, z: -1.75, r: 0.3 },
  { kind: "tire", x: 2.3, z: 1.0, r: 0.4 },
  { kind: "can", x: -0.55, z: 1.5, r: 0.9, color: "#D8382F" },
  { kind: "box", x: 2.25, z: -1.6, r: -0.35 },
  { kind: "paper", x: -1.9, z: 1.9, r: 0 },
  { kind: "bottle", x: 0.65, z: -1.35, r: 2.2 },
  { kind: "bag", x: 2.5, z: -0.35, r: 1.2 },
  { kind: "can", x: -2.15, z: 0.55, r: 2.6, color: "#3FA34D" },
  { kind: "paper", x: 1.55, z: 2.1, r: 0 },
  { kind: "box", x: -2.45, z: -0.5, r: 0.5 },
  { kind: "bottle", x: -1.25, z: 2.35, r: 0.4 },
  { kind: "tire", x: -0.6, z: -1.95, r: 0.1 },
  { kind: "paper", x: 0.3, z: 1.2, r: 0 },
  { kind: "can", x: 1.7, z: -1.05, r: 0.3, color: "#2F7FD8" },
  { kind: "bag", x: 1.1, z: -2.05, r: 2.5 },
  { kind: "paper", x: -1.65, z: -1.2, r: 0 },
  { kind: "bottle", x: 2.05, z: 1.75, r: 1.1 },
  { kind: "can", x: -2.6, z: 1.45, r: 1.7, color: "#E9B23A" },
  { kind: "paper", x: 2.6, z: 0.45, r: 0 },
  { kind: "box", x: -0.15, z: -2.1, r: 0.15 },
];

/** Ein Stück Müll – grob und klar erkennbar wie die übrigen Low-Poly-Teile. */
function Junk({ kind, x, z, r, color }: JunkSpec) {
  if (kind === "bag")
    return (
      <group position={[x, 0, z]} rotation={[0, r, 0]}>
        <mesh position={[0, 0.27, 0]} scale={[1, 0.85, 0.9]} material={lowpoly("#2E3138")} castShadow>
          <icosahedronGeometry args={[0.33, 1]} />
        </mesh>
        {/* Knoten oben */}
        <mesh position={[0, 0.6, 0]} material={lowpoly("#2E3138")}>
          <coneGeometry args={[0.09, 0.16, 5]} />
        </mesh>
      </group>
    );
  if (kind === "box")
    return (
      <group position={[x, 0, z]} rotation={[0, r, 0]}>
        <mesh position={[0, 0.17, 0]} material={lowpoly("#C9A36B")} castShadow>
          <boxGeometry args={[0.52, 0.34, 0.42]} />
        </mesh>
        {/* aufgeklappte Laschen an der Oberkante */}
        <mesh position={[0, 0.39, 0.27]} rotation={[0.9, 0, 0]} material={lowpoly("#B58F5A")}>
          <boxGeometry args={[0.5, 0.2, 0.02]} />
        </mesh>
        <mesh position={[0, 0.39, -0.27]} rotation={[-0.9, 0, 0]} material={lowpoly("#B58F5A")}>
          <boxGeometry args={[0.5, 0.2, 0.02]} />
        </mesh>
      </group>
    );
  if (kind === "tire")
    return (
      <mesh position={[x, 0.1, z]} rotation={[-Math.PI / 2 + 0.12, 0, r]} material={lowpoly("#2A2C31")} castShadow>
        <torusGeometry args={[0.24, 0.1, 6, 12]} />
      </mesh>
    );
  if (kind === "can")
    return (
      <group position={[x, 0.07, z]} rotation={[0, r, Math.PI / 2]}>
        <mesh material={lowpoly(color ?? "#D8382F")} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 0.2, 8]} />
        </mesh>
        <mesh position={[0, 0.105, 0]} material={lowpoly("#C9CDD2")}>
          <cylinderGeometry args={[0.065, 0.07, 0.012, 8]} />
        </mesh>
      </group>
    );
  if (kind === "bottle")
    return (
      <group position={[x, 0.08, z]} rotation={[0, r, Math.PI / 2]}>
        <mesh material={lowpoly("#DDE8EE")} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 0.3, 8]} />
        </mesh>
        {/* Etikett 4 mm über der Flasche, Hals und Deckel */}
        <mesh material={lowpoly("#3D7BD9")}>
          <cylinderGeometry args={[0.084, 0.084, 0.1, 8]} />
        </mesh>
        <mesh position={[0, 0.2, 0]} material={lowpoly("#DDE8EE")}>
          <cylinderGeometry args={[0.035, 0.07, 0.1, 8]} />
        </mesh>
        <mesh position={[0, 0.27, 0]} material={lowpoly("#3D7BD9")}>
          <cylinderGeometry args={[0.038, 0.038, 0.04, 8]} />
        </mesh>
      </group>
    );
  return (
    <mesh position={[x, 0.08, z]} rotation={[0.4, x * 3, 0.2]} material={lowpoly("#F2F2EE")} castShadow>
      <icosahedronGeometry args={[0.11, 0]} />
    </mesh>
  );
}
