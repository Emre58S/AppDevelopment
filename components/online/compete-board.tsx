// Datei: components/online/compete-board.tsx
// Ansicht „Wettkampf“ 1:1 nach dem Entwurf des Nutzers (14.12.): Holztafel mit Pokal und Schild, darauf vier
// Pergament-Zeilen mit Symbol und blauem Play-Knopf. Bilder aus tools/wettkampf-bilder.ps1, Texte echt (DE/EN).
// Die Tafel liegt genau dort, wo auf der Online-Hauptseite die Karten liegen – ringsum ist dieselbe Kulisse zu sehen,
// ihre geglätteten Stellen unter den Karten bleiben verdeckt.

import { Image, type ImageSource, type ImageStyle } from "expo-image";
import { Animated, StyleSheet, Text, View } from "react-native";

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
/** Tafel-Bild in Bildpunkten. Oben (Pokal, Schild, Ecken) und unten (Ecken) bleiben unverzerrt, die Mitte
 *  (nur Seitenrahmen und Pergament) wird gestreckt. */
const W = 893;
const H = 1156;
const HEAD = 300;
const FOOT = 135;
/** Lage in Koordinaten der Online-Seite (wie die Karten dort): Rahmen x 46…710, Schild oben auf Höhe der Tafel
 *  „Parcours des Tages“ (y 258), Unterkante wie die Bretter „Freunde“/„Rangliste“ (y 1228). */
const PAGE_X = 46;
const PAGE_W = 664;
const SIGN_Y = 104;
const PAGE_TOP = 258 - SIGN_Y * (PAGE_W / W);
const PAGE_BOTTOM = 1230;
/** Höhe der gestreckten Tafel in Tafel-Bildpunkten. */
const H2 = ((PAGE_BOTTOM - PAGE_TOP) * W) / PAGE_W;
/** Zeilen: 772 × 192, gleichmäßig verteilt zwischen Schild und unterem Rand. */
const ROW_TOP = 272;
const ROW_H = 192;
const ROW_GAP = (H2 - FOOT + 85 - ROW_TOP - 4 * ROW_H) / 3;

export type CompeteRow = { title: string; desc: string; onPress: () => void };

export function CompeteBoard({ height, title, rows }: { height: number | null; title: string; rows: CompeteRow[] }) {
  const { k, at: page } = useBoardLayout(height);
  const appear = useEnter(0);
  /** Bildschirmpunkte je Tafel-Bildpunkt. */
  const s = (PAGE_W / W) * k;
  const at = ([x, y, w, h]: [number, number, number, number]) => ({ position: "absolute" as const, left: x * s, top: y * s, width: w * s, height: h * s });
  // Schriftgröße so, dass die Zeile sicher passt (auch im Web): Fredoka ≈ 0,5 Schriftgröße je Zeichen
  const fit = (text: string, size: number, width: number) => Math.min(size, width / Math.max(1, text.length * 0.5)) * s;
  /** Streifen der Tafel: Quellzeilen sy…sy+sh auf die Zielzeilen y…y+h gezogen (1 Punkt Überlappung gegen Fugen). */
  const slice = (sy: number, sh: number, y: number, h: number) => {
    const f = h / sh;
    return (
      <View pointerEvents="none" style={{ position: "absolute", left: 0, top: y * s, width: W * s, height: h * s + 1, overflow: "hidden" }}>
        <Image
          source={BOARD}
          contentFit="fill"
          style={{ position: "absolute", left: 0, width: W * s, top: -sy * f * s, height: H * f * s } as ImageStyle}
          accessibilityIgnoresInvertColors
        />
      </View>
    );
  };

  return (
    <Animated.View style={[page([PAGE_X, PAGE_TOP, PAGE_W, PAGE_BOTTOM - PAGE_TOP]), appear]}>
      {slice(HEAD, H - HEAD - FOOT, HEAD, H2 - HEAD - FOOT)}
      {slice(0, HEAD, 0, HEAD)}
      {slice(H - FOOT, FOOT, H2 - FOOT, FOOT)}
      <View style={[at([200, 128, 494, 84]), styles.center]} accessible accessibilityRole="header" accessibilityLabel={title}>
        <Outlined text={title.toUpperCase()} style={[styles.title, { fontSize: fit(title, 68, 440), lineHeight: 80 * s }]} width={3.5 * s} outline="#6B3E1C" />
      </View>
      {rows.map((row, i) => (
        <Push key={i} box={[60, ROW_TOP + i * (ROW_H + ROW_GAP), 772, ROW_H]} at={at} label={`${row.title}. ${row.desc}`} onPress={row.onPress} enter={100 + i * 80}>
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
