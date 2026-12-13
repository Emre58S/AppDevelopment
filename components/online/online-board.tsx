// Datei: components/online/online-board.tsx — Bereich „Online“ nach dem Entwurf des Nutzers (13.12.)
//
// Wie das Regal (app/buch.tsx): alle Teile sind aus dem Entwurf ausgeschnitten (tools/online-bilder.ps1,
// assets/online/entwurf) und liegen an ihren Entwurfs-Koordinaten (756 × 1344 Bildpunkte). Die Höhe wird auf
// den freien Platz zwischen Statusleiste und unterer Leiste gerechnet, die Breite begrenzt die Größe.
//   Kopf:      Zurück · Holzschild „ONLINE“ · Spieler (Spitzname) · Sterne
//   Tafel:     Parcours des Tages – Restzeit, Bestwert, Aufgabe, „Spielen“ startet sofort
//   Wettkampf: Zeit-Sprint, Survival und 10er-Rennen (Auswahl im Blatt)
//   Freunde · Rangliste

import { Image, type ImageSource, type ImageStyle } from "expo-image";
import { type ReactNode, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useShell } from "@/components/nav/shell-context";
import { tapHaptic } from "@/components/ui/press";
import { useAppSettings } from "@/providers/app-settings";
import { sfx } from "@/utils/sfx";

export const BOARD_ART = {
  scene: require("@/assets/online/entwurf/kulisse.jpg"),
  back: require("@/assets/regal/zurueck.png"),
  banner: require("@/assets/regal/schild.png"),
  player: require("@/assets/online/entwurf/spieler.png"),
  stars: require("@/assets/online/entwurf/sterne.png"),
  board: require("@/assets/online/entwurf/tafel.png"),
  target: require("@/assets/online/entwurf/ziel.png"),
  clock: require("@/assets/online/entwurf/uhr.png"),
  cup: require("@/assets/online/entwurf/pokal-klein.png"),
  list: require("@/assets/online/entwurf/liste.png"),
  bigButton: require("@/assets/online/entwurf/knopf-gross.png"),
  button: require("@/assets/online/entwurf/knopf.png"),
  woodButton: require("@/assets/online/entwurf/knopf-holz.png"),
  plankWide: require("@/assets/online/entwurf/brett-breit.png"),
  plank: require("@/assets/online/entwurf/brett.png"),
  flags: require("@/assets/online/entwurf/flaggen.png"),
  friends: require("@/assets/online/entwurf/freunde.png"),
  trophy: require("@/assets/online/entwurf/pokal.png"),
};

/** Entwurf in Bildpunkten; sichtbarer Inhalt liegt in y 40…1232, x 28…730. */
const W = 756;
const TOP = 40;
const BOTTOM = 1234;
export const INK = "#4A2B14";
const FONT = "Fredoka_700Bold";
const FONT_SEMI = "Fredoka_600SemiBold";

type Box = [x: number, y: number, w: number, h: number];

/** Gruppen des Entwurfs, die zusammen bleiben (Kopf, Tafel, Wettkampf, Freunde/Rangliste). */
const GROUPS: Box[] = [
  [28, 38, 702, 112],
  [46, 256, 668, 552],
  [44, 818, 668, 184],
  [44, 1012, 668, 222],
];

/**
 * Maßstab und Lage: Entwurfs-Koordinaten → Bildschirm. `height` = gemessene Höhe der Seite; bis zur Messung gilt
 * die Fensterhöhe. Größen wachsen mit `k` (Breite), Lagen mit `ky` (ganze Höhe) – so füllt die Seite den
 * Bildschirm, und jedes Teil bleibt mittig über seiner Stelle in der Kulisse (die ebenso gestreckt wird).
 */
export function useBoardLayout(height: number | null) {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const shell = useShell();
  const top = insets.top;
  const bottom = (shell.inShell ? shell.bottomInset : insets.bottom) + 6;
  const avail = (height ?? window.height) - top - bottom;
  const k = Math.min(window.width / 724, avail / (BOTTOM - TOP));
  const ky = Math.max(k, avail / (BOTTOM - TOP));
  // Jede Gruppe (Kopf, Tafel, Wettkampf, untere Reihe) rückt als Ganzes: ihre Mitte nach ky, ihr Inhalt nach k
  const at = ([x, y, w, h]: Box) => {
    const [, gy, , gh] = GROUPS.find(([, g0, , g1]) => y >= g0 && y < g0 + g1) ?? [0, y, 0, h];
    const groupTop = top + (gy + gh / 2 - TOP) * ky - (gh * k) / 2;
    return {
      position: "absolute" as const,
      left: window.width / 2 + (x - W / 2) * k,
      top: groupTop + (y - gy) * k,
      width: w * k,
      height: h * k,
    };
  };
  /** Kulisse genau unter den Karten: gleich breit wie at(), in der Höhe gestreckt wie die Lagen. */
  const scene = {
    position: "absolute" as const,
    left: window.width / 2 - (W / 2) * k,
    top: top - TOP * ky,
    width: W * k,
    height: 1344 * ky,
  };
  /** Unterkante des Kopfes (Zurück-Knopf, Schild). */
  const headerBottom = top + (150 - TOP) * ky;
  return { k, at, window, scene, headerBottom };
}

/** Knopf mit Federdruck (wie auf dem Startschirm). */
export function Push({ box, at, label, onPress, children }: { box: Box; at: (b: Box) => object; label: string; onPress: () => void; children: ReactNode }) {
  const { reduceMotion } = useAppSettings();
  const [v] = useState(() => new Animated.Value(1));
  const to = (n: number) => Animated.spring(v, { toValue: n, speed: 40, bounciness: n === 1 ? 12 : 0, useNativeDriver: true }).start();
  return (
    <Animated.View style={[at(box), { transform: [{ scale: v }] }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPressIn={() => !reduceMotion && to(0.93)}
        onPressOut={() => to(1)}
        onPress={() => {
          sfx("tap");
          tapHaptic();
          onPress();
        }}
        style={StyleSheet.absoluteFill}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

/** Bild füllt seinen Platz. */
export function Art({ source, style }: { source: ImageSource; style?: object }) {
  return <Image source={source} contentFit="fill" style={[StyleSheet.absoluteFill as ImageStyle, style]} accessibilityIgnoresInvertColors />;
}

/** Schrift in einem Kasten des Entwurfs (zentriert oder linksbündig). */
export function Label({
  text,
  size,
  k,
  color = INK,
  bold = true,
  align = "center",
  header,
  left = 0,
  lines = 1,
}: {
  text: string;
  size: number;
  k: number;
  color?: string;
  bold?: boolean;
  align?: "center" | "left";
  header?: boolean;
  /** Abstand links (Bildschirmpunkte), z. B. neben einem Symbol. */
  left?: number;
  /** Höchstzahl der Zeilen (lange Aufgaben dürfen umbrechen). */
  lines?: number;
}) {
  return (
    <View style={[StyleSheet.absoluteFill, styles.center, align === "left" && styles.left, { left, right: left ? 8 : 0 }]}>
      <Text
        accessibilityRole={header ? "header" : undefined}
        allowFontScaling={false}
        numberOfLines={lines}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        style={{ fontFamily: bold ? FONT : FONT_SEMI, fontSize: size * k, color, textAlign: align }}
      >
        {text}
      </Text>
    </View>
  );
}

/** Kopf wie im Entwurf: Zurück, Holzschild mit Titel, Spieler-Chip (Level; Antippen = Spitzname) und Sterne. */
export function BoardHeader({
  height,
  title,
  backLabel,
  onBack,
  level,
  playerLabel,
  onPlayer,
  stars,
  starsLabel,
  onStars,
}: {
  height: number | null;
  title: string;
  backLabel: string;
  onBack: () => void;
  level: string;
  playerLabel: string;
  onPlayer: () => void;
  stars: number;
  starsLabel: string;
  onStars: () => void;
}) {
  const { k, at } = useBoardLayout(height);
  return (
    <>
      <Push box={[28, 45, 94, 97]} at={at} label={backLabel} onPress={onBack}>
        <Image source={BOARD_ART.back} contentFit="contain" style={StyleSheet.absoluteFill as ImageStyle} accessibilityIgnoresInvertColors />
      </Push>
      <View pointerEvents="none" style={at([211, 44, 334, 120])}>
        <Image source={BOARD_ART.banner} contentFit="contain" style={StyleSheet.absoluteFill as ImageStyle} accessibilityIgnoresInvertColors />
        <View style={[StyleSheet.absoluteFill, { left: 50 * k, right: 50 * k, bottom: 26 * k }]}>
          <Outline text={title} size={46 * k} />
        </View>
      </View>
      <Push box={[558, 40, 88, 106]} at={at} label={playerLabel} onPress={onPlayer}>
        <Art source={BOARD_ART.player} />
        <View style={[styles.abs, { left: 10 * k, right: 10 * k, top: 66 * k, height: 26 * k }]}>
          <Label text={level} size={18} k={k} />
        </View>
      </Push>
      <Push box={[648, 52, 82, 92]} at={at} label={`${starsLabel}: ${stars}`} onPress={onStars}>
        <Art source={BOARD_ART.stars} />
        <View style={[styles.abs, { left: 8 * k, right: 8 * k, top: 52 * k, height: 30 * k }]}>
          <Label text={String(stars)} size={25} k={k} />
        </View>
      </Push>
    </>
  );
}

/** Helle Schrift mit dunkler Kontur (Holzschild). */
function Outline({ text, size }: { text: string; size: number }) {
  const d = Math.max(1.5, size / 16);
  return (
    <View style={[StyleSheet.absoluteFill, styles.center]}>
      {[
        [-d, 0],
        [d, 0],
        [0, -d],
        [0, d],
        [0, d * 2],
      ].map(([x, y]) => (
        <Text key={`${x},${y}`} allowFontScaling={false} numberOfLines={1} style={[styles.outline, { fontSize: size, transform: [{ translateX: x }, { translateY: y }] }]}>
          {text}
        </Text>
      ))}
      <Text accessibilityRole="header" allowFontScaling={false} numberOfLines={1} style={{ fontFamily: FONT, fontSize: size, color: "#FFF1D6" }}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  abs: { position: "absolute" },
  center: { alignItems: "center", justifyContent: "center" },
  left: { alignItems: "flex-start" },
  outline: { position: "absolute", fontFamily: FONT, color: "#5A3517" },
});
