// Datei: components/online/compete-board.tsx
// Ansicht „Wettkampf“ 1:1 nach dem Entwurf des Nutzers (14.12.): Holztafel mit Pokal und Schild, darauf vier
// Pergament-Zeilen mit Symbol und blauem Play-Knopf. Bilder aus tools/wettkampf-bilder.ps1, Texte echt (DE/EN).

import { Image, type ImageSource, type ImageStyle } from "expo-image";
import { Animated, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useShell } from "@/components/nav/shell-context";
import { Push, useBoardLayout } from "@/components/online/online-board";
import { Shine, useEnter } from "@/components/ui/idle";
import { Outlined } from "@/components/ui/outlined-text";

const BOARD: ImageSource = require("@/assets/online/wettkampf/tafel.png");
const ROWS: ImageSource[] = [
  require("@/assets/online/wettkampf/zeile1.png"),
  require("@/assets/online/wettkampf/zeile2.png"),
  require("@/assets/online/wettkampf/zeile3.png"),
  require("@/assets/online/wettkampf/zeile4.png"),
];
/** Maße der Tafel in Entwurfs-Punkten. */
const W = 893;
const H = 1156;

export type CompeteRow = { title: string; desc: string; onPress: () => void };

export function CompeteBoard({ height, title, rows }: { height: number | null; title: string; rows: CompeteRow[] }) {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const shell = useShell();
  const { headerBottom } = useBoardLayout(height);
  const appear = useEnter(0);
  const bottom = (shell.inShell ? shell.bottomInset : insets.bottom) + 4;
  const avail = (height ?? window.height) - headerBottom - bottom;
  const s = Math.min((window.width * 0.93) / W, avail / H);
  const left = (window.width - W * s) / 2;
  const top = headerBottom + Math.max(0, avail - H * s) * 0.3;
  const at = ([x, y, w, h]: [number, number, number, number]) => ({ position: "absolute" as const, left: x * s, top: y * s, width: w * s, height: h * s });
  // Schriftgröße so, dass die Zeile sicher passt (auch im Web): Fredoka ≈ 0,54 Schriftgröße je Zeichen
  const fit = (text: string, size: number, width: number) => Math.min(size, width / Math.max(1, text.length * 0.5)) * s;

  return (
    <Animated.View style={[{ position: "absolute", left, top, width: W * s, height: H * s }, appear]}>
      <Image source={BOARD} contentFit="fill" style={StyleSheet.absoluteFill as ImageStyle} accessibilityIgnoresInvertColors />
      <View style={[at([200, 128, 494, 84]), styles.center]} accessible accessibilityRole="header" accessibilityLabel={title}>
        <Outlined text={title.toUpperCase()} style={[styles.title, { fontSize: fit(title, 68, 440), lineHeight: 80 * s }]} width={3.5 * s} outline="#6B3E1C" />
      </View>
      {rows.map((row, i) => (
        <Push key={i} box={[60, 272 + i * 200, 772, 192]} at={at} label={`${row.title}. ${row.desc}`} onPress={row.onPress} enter={100 + i * 80}>
          <Image source={ROWS[i]} contentFit="fill" style={StyleSheet.absoluteFill as ImageStyle} accessibilityIgnoresInvertColors />
          <View style={[at([228, 24, 372, 148]), styles.texts]}>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.rowTitle, { fontSize: fit(row.title, 42, 376) }]}>
              {row.title}
            </Text>
            <Text allowFontScaling={false} numberOfLines={2} style={[styles.rowDesc, { fontSize: 28 * s, lineHeight: 33 * s }]}>
              {row.desc}
            </Text>
          </View>
          <View pointerEvents="none" style={at([610, 36, 140, 116])}>
            <Shine width={140 * s} radius={22 * s} every={5000} delay={900 + i * 350} />
          </View>
        </Push>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  title: { fontFamily: "Fredoka_700Bold", color: "#FFF1D6", textAlign: "center" },
  texts: { justifyContent: "center" },
  rowTitle: { fontFamily: "Fredoka_700Bold", color: "#4A2514" },
  rowDesc: { fontFamily: "Fredoka_600SemiBold", color: "#8A4A22" },
});
