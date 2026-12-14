// Datei: components/online/online-look.tsx
//
// Look für den Bereich „Online“ (Schalter NEW_ONLINE_LOOK, siehe JUICE.md):
// Bühne der Reiter Freunde/Rangliste (Wiese aus dem Entwurf, weichgezeichnet), Pergament-Fläche, Auswahl-Zeilen
// im Startblatt und Regel-Zeilen; eigene Low-Poly-Symbole statt Emoji (assets/online, tools/online-icons.ps1).
// Die Startseite des Bereichs (Tafel, Bretter) steht in components/online/online-board.tsx.

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Image, type ImageSource } from "expo-image";
import { type ComponentRef, type ReactNode, useEffect, useRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useShell } from "@/components/nav/shell-context";
import { press, tapHaptic } from "@/components/ui/press";
import { type AreaKey } from "@/constants/areas";
import { sfx } from "@/utils/sfx";

const INK = "#33313F";
const CREAM = "#FFF8E6";
const EDGE = "#CFBB8C";
const GOLD = "#FFC83A";
const FONT_BOLD = "Fredoka_700Bold";
const FONT_SEMI = "Fredoka_600SemiBold";

/** Low-Poly-Symbole des Bereichs (192 px, durchsichtig). */
export const ONLINE_ICONS = {
  ziel: require("@/assets/online/ziel.png"),
  uhr: require("@/assets/online/uhr.png"),
  schild: require("@/assets/online/schild.png"),
  geist: require("@/assets/online/geist.png"),
  freunde: require("@/assets/online/freunde.png"),
  pokal: require("@/assets/online/pokal.png"),
} as const;

/** Bühne: Pfad-Karte (Welt 6, Burg und Berge) weichgezeichnet als Hintergrund, darauf der Inhalt. */
export function OnlineScene({ scrollKey, area, padTop = 12, children }: { scrollKey: string; area: AreaKey; padTop?: number; children: ReactNode }) {
  const shell = useShell();
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const topSignal = shell.topSignal[area];
  useEffect(() => {
    ref.current?.scrollTo({ y: 0, animated: false });
  }, [topSignal, scrollKey]);
  return (
    <View style={styles.screen}>
      <Image source={require("@/assets/online/entwurf/kulisse.jpg")} contentFit="cover" blurRadius={14} style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
      <View pointerEvents="none" style={styles.wash} />
      <ScrollView
        ref={ref}
        contentContainerStyle={[styles.content, { paddingTop: padTop, paddingBottom: (shell.inShell ? shell.bottomInset : 0) + 24 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </View>
  );
}

/** Auswahl im Startblatt (Online-Gegner / Gegen deinen Ghost): blaue Zeile mit Symbol. */
export function OptionRow({ icon, title, desc, onPress }: { icon: ImageSource; title: string; desc: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${desc}`}
      onPress={() => {
        sfx("tap");
        tapHaptic();
        onPress();
      }}
      style={({ pressed }) => [styles.option, pressed && press.pressed]}
    >
      {/* Low-Poly-Relief: helle Facette oben, dunklere unten, feine Kante */}
      <LinearGradient colors={["#4F8FD4", "#2D6FB3", "#255E9B"]} locations={[0, 0.55, 1]} style={[StyleSheet.absoluteFill, styles.optionFace]} />
      <View pointerEvents="none" style={styles.optionFacet} />
      <View style={styles.iconBadge}>
        <Image source={icon} style={styles.icon40} accessibilityIgnoresInvertColors />
      </View>
      <View style={styles.flex}>
        <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.optionTitle}>
          {title}
        </Text>
        <Text maxFontSizeMultiplier={1.2} numberOfLines={2} style={styles.optionDesc}>
          {desc}
        </Text>
      </View>
      <View style={styles.playBadge}>
        <MaterialCommunityIcons name="play" size={22} color="#FFFFFF" />
      </View>
    </Pressable>
  );
}

/** Regel-Zeile im ⓘ-Blatt: Punktzahl links als Plakette, Text rechts. */
export function RuleRow({ points, text }: { points: string; text: string }) {
  return (
    <View style={styles.rule}>
      <View style={styles.ruleBadge}>
        <Text maxFontSizeMultiplier={1.2} style={styles.ruleBadgeText}>
          {points}
        </Text>
      </View>
      <Text maxFontSizeMultiplier={1.3} style={styles.ruleText}>
        {text}
      </Text>
    </View>
  );
}

/** Pergament mit Holzrand für Inhalte, die ihr eigenes Aussehen mitbringen (Freunde, Rangliste). */
export function OnlinePanel({ children }: { children: ReactNode }) {
  return <View style={[styles.panel, styles.parchment]}>{children}</View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#6FB3E8" },
  wash: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(255,248,230,0.12)" },
  content: { paddingHorizontal: 16, paddingTop: 12, gap: 12 },
  flex: { flex: 1 },
  parchment: { backgroundColor: "#FBE7C6", borderWidth: 4, borderColor: "#A0683A", borderRadius: 16 },
  icon48: { width: 48, height: 48 },
  icon44: { width: 44, height: 44 },
  icon40: { width: 40, height: 40 },

  // Karte im Knopf-Blau (#2D6FB3) mit Relief, feiner Kante und weichem Schatten (Nutzer, 14.12.)
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 66,
    padding: 10,
    borderRadius: 18,
    backgroundColor: "#2D6FB3",
    borderWidth: 1.5,
    borderColor: "#1F548C",
    borderBottomWidth: 6,
    borderBottomColor: "#1D4E85",
    overflow: "hidden",
    boxShadow: "0px 3px 6px rgba(74,43,20,0.25)",
  },
  optionFace: { borderRadius: 16 },
  // schräge helle Facette oben links wie bei den Holz-Knöpfen
  optionFacet: { position: "absolute", left: 10, right: "45%", top: 3, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.35)" },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F5E7C6",
    borderWidth: 2,
    borderColor: "#A66A3E",
    borderBottomWidth: 4,
  },
  playBadge: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: "#1D4E85", paddingLeft: 2 },
  optionTitle: { fontFamily: FONT_BOLD, fontSize: 17, color: "#FFFFFF", textShadowColor: "rgba(20,50,90,0.6)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 0 },
  optionDesc: { fontFamily: FONT_SEMI, fontSize: 13, lineHeight: 17, color: "#EAF2FF" },

  rule: { flexDirection: "row", alignItems: "center", gap: 10 },
  ruleBadge: { minWidth: 40, height: 32, paddingHorizontal: 6, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: GOLD },
  ruleBadgeText: { fontFamily: FONT_BOLD, fontSize: 16, color: INK },
  ruleText: { flex: 1, fontFamily: FONT_SEMI, fontSize: 15, color: INK },

  panel: { padding: 14, borderRadius: 20, backgroundColor: CREAM, borderBottomWidth: 5, borderColor: EDGE, gap: 12 },
});

/** Zeile mit zwei Bereichs-Karten nebeneinander. */
