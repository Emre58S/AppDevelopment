// Datei: components/game/world-scene.tsx — Level-Hintergrund als ganzes gemaltes Bild (Nutzer, 14.12.: „alles 1:1
// übernehmen, auch den Boden“). Das Bild ist der Hintergrund der Szene; es wird so verschoben und skaliert, dass die
// 3D-Tonnen genau auf den Stellplätzen der (aus dem Bild entfernten) gemalten Tonnen stehen – Tonnen bleiben in Lage
// und Größe wie immer. Bilder: tools/welt1-kulisse.ps1. Unter jeder Tonne ein weicher Schatten.

import { useThree } from "@react-three/fiber/native";
import { useEffect } from "react";
import * as THREE from "three";

import { type GameLayout } from "@/game/layout";

/** Gemaltes Level-Bild: Größe, Breite einer gemalten Tonne, deren Unterkante (y) und die Mitte der Reihe (x). */
type FullScene = { src: number; w: number; h: number; binW: number; binBottom: number; centerX: number };

/** Index = Pfad-Welt (0 = Welt 1). */
export const WORLD_SCENES: (FullScene | undefined)[] = [
  { src: require("../../assets/start/welt1-voll.jpg"), w: 756, h: 2144, binW: 150, binBottom: 1215, centerX: 378 },
  // Welt 2 (Scheune) und 3 (Blumenwiese), tools/welt-voll.ps1: Tonnenmaß wie in Welt 1 aus dem (entfernten) Korb
  // abgeleitet – Brettbreite ≙ 0,87 Tonnen, Mastfuß 1,63 Tonnen über deren Unterkante. Welt 4: Kulisse + Waldboden.
  { src: require("../../assets/start/welt2-voll.jpg"), w: 768, h: 1976, binW: 168, binBottom: 1066, centerX: 384 },
  { src: require("../../assets/start/welt3-voll.jpg"), w: 768, h: 1976, binW: 138, binBottom: 1038, centerX: 384 },
];

const cache = new Map<number, THREE.Texture>();
function texture(src: number) {
  let tex = cache.get(src);
  if (!tex) {
    // R3F (native) lädt Asset-Module über expo-asset – Modul-ID als „URL“ (wie bin-label-textures.ts)
    tex = new THREE.TextureLoader().load(src as unknown as string);
    tex.colorSpace = THREE.SRGBColorSpace;
    cache.set(src, tex);
  }
  return tex;
}

export function WorldScene({ world, layout }: { world: number; layout: GameLayout }) {
  const full = WORLD_SCENES[world];
  const scene = useThree((s) => s.scene);
  const size = useThree((s) => s.size);

  useEffect(() => {
    if (!full) return;
    const tex = texture(full.src);
    const rect = layout.binRects[0];
    if (!rect) return;
    // Bildpunkt → Bildschirm: Maßstab aus der Tonnenbreite, Unterkante und Mitte der Reihe deckungsgleich
    const s = rect.w / full.binW;
    const tx = size.width / 2 - full.centerX * s;
    const ty = rect.y + rect.h - full.binBottom * s;
    tex.repeat.set(size.width / s / full.w, size.height / s / full.h);
    tex.offset.set(-tx / s / full.w, 1 - (size.height - ty) / s / full.h);
    // eslint-disable-next-line react-hooks/immutability -- Hintergrund der R3F-Szene setzen (gehört zur Szene)
    scene.background = tex;
    return () => {
      scene.background = null;
    };
  }, [full, scene, size.width, size.height, layout]);

  if (!full) return null;
  return (
    <>
      {layout.bins.map((b, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[b.x - 0.08, 0.004, b.z + 0.08]} scale={[1.15, 0.75, 1]} renderOrder={-1}>
          <circleGeometry args={[0.56, 20]} />
          <meshBasicMaterial color="#2A1C10" transparent opacity={0.3} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}
