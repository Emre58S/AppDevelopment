// Datei: components/online/online-look.tsx
//
// Neuer Look für den Bereich „Online“ (TESTWEISE, siehe JUICE.md – Schalter NEW_ONLINE_LOOK):
// Wiese als Hintergrund, Holzschild als Überschrift, dicke Reiter und Karten mit Kante unten
// wie die Knöpfe auf dem Startschirm. Keine neuen Bilder – nur Farben, Formen und Emoji.

import { Image } from "expo-image";
import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { useShell } from "@/components/nav/shell-context";
import { Outlined } from "@/components/ui/outlined-text";
import { press, tapHaptic } from "@/components/ui/press";
import { type AreaKey } from "@/constants/areas";
import { sfx } from "@/utils/sfx";

const INK = "#33303F";
const SOFT = "#6B6477";
const CREAM = "#FFF8E6";
const EDGE = "#CFBB8C";
const GOLD = "#FFC83A";
const GOLD_EDGE = "#C98A00";
const NAVY = "#3E4D72";

/** Wiese + Himmel, darauf Schild, Reiter und Inhalt. */
export function OnlineFrame({ title, subtitle, scrollKey, area, children }: { title: string; subtitle: string; scrollKey: string; area: AreaKey; children: ReactNode }) {
  const shell = useShell();
  const { width } = useWindowDimensions();
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const topSignal = shell.topSignal[area];
  useEffect(() => {
    ref.current?.scrollTo({ y: 0, animated: false });
  }, [topSignal, scrollKey]);
  const plaqueW = Math.min(width * 0.8, 330);
  return (
    <View style={styles.screen}>
      <Image source={require("@/assets/book/hintergrund.png")} contentFit="cover" style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
      <ScrollView
        ref={ref}
        contentContainerStyle={[styles.content, { paddingBottom: (shell.inShell ? shell.bottomInset : 0) + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={`${title}. ${subtitle}`}
          style={{ width: plaqueW, height: plaqueW * (250 / 760), alignSelf: "center" }}
        >
          <Image source={require("@/assets/pfad/sign-plaque.png")} contentFit="fill" style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
          <View style={styles.plaqueText}>
            <Outlined text={title} style={styles.plaqueTitle} width={2.5} />
            <Outlined text={subtitle} style={styles.plaqueSub} width={1.5} />
          </View>
        </View>
        {children}
      </ScrollView>
    </View>
  );
}

/** Dicke Reiter: gewählt = Gold mit dunkler Kante, sonst Creme. */
export function OnlineTabs<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View accessibilityRole="radiogroup" style={styles.tabs}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={o.label}
            onPress={() => {
              sfx("tap");
              tapHaptic();
              onChange(o.value);
            }}
            style={({ pressed }) => [styles.tab, on ? styles.tabOn : styles.tabOff, pressed && press.pressed]}
          >
            <Text maxFontSizeMultiplier={1.25} numberOfLines={1} adjustsFontSizeToFit style={[styles.tabText, on && { color: INK }]}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Creme-Fläche für Inhalte, die ihr eigenes Aussehen mitbringen (Freunde, Rangliste). */
export function OnlinePanel({ children }: { children: ReactNode }) {
  return <View style={styles.panel}>{children}</View>;
}

/** Spielmodus als dicke Karte: farbiges Symbol-Feld, Titel, Text, Stand von heute, Pfeil. */
export function ModeCard({
  emoji,
  accent,
  title,
  desc,
  stand,
  emphasize,
  onPress,
}: {
  emoji: string;
  accent: string;
  title: string;
  desc: string;
  stand?: string | null;
  index?: number;
  emphasize?: boolean;
  onPress: () => void;
}) {
  const [down] = useState(() => new Animated.Value(1));
  const spring = (to: number) => Animated.spring(down, { toValue: to, speed: 40, bounciness: to === 1 ? 12 : 0, useNativeDriver: true }).start();
  return (
    <Animated.View style={{ transform: [{ scale: down }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[title, desc, stand].filter(Boolean).join(". ")}
        onHoverIn={() => spring(1.02)}
        onHoverOut={() => spring(1)}
        onPressIn={() => spring(0.96)}
        onPressOut={() => spring(1)}
        onPress={() => {
          sfx("tap");
          tapHaptic();
          onPress();
        }}
        style={[styles.card, emphasize && styles.cardHot]}
      >
        <View style={[styles.badge, { backgroundColor: accent }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Text style={styles.badgeEmoji}>{emoji}</Text>
        </View>
        <View style={styles.cardText}>
          <Text maxFontSizeMultiplier={1.25} numberOfLines={1} style={styles.cardTitle}>
            {title}
          </Text>
          <Text maxFontSizeMultiplier={1.25} numberOfLines={2} style={styles.cardDesc}>
            {desc}
          </Text>
          {stand ? (
            <View style={styles.stand}>
              <Text maxFontSizeMultiplier={1.25} numberOfLines={1} style={styles.standText}>
                {stand}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={styles.go}>
          <Text allowFontScaling={false} style={styles.goText}>
            ›
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#8CCBEF" },
  content: { paddingHorizontal: 16, paddingTop: 12, gap: 14 },
  plaqueText: { position: "absolute", left: "7%", right: "7%", top: "30%", height: "60%", alignItems: "center", justifyContent: "center" },
  plaqueTitle: { color: "#FFF3D6", fontSize: 24, lineHeight: 29, fontWeight: "900", textAlign: "center" },
  plaqueSub: { color: "#FFD98A", fontSize: 13, lineHeight: 17, fontWeight: "800", textAlign: "center" },
  tabs: { flexDirection: "row", gap: 8 },
  tab: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", paddingHorizontal: 6, borderRadius: 18, borderBottomWidth: 5 },
  tabOn: { backgroundColor: GOLD, borderBottomColor: GOLD_EDGE },
  tabOff: { backgroundColor: CREAM, borderBottomColor: EDGE },
  tabText: { fontFamily: "Fredoka_700Bold", fontSize: 15, color: SOFT },
  panel: { padding: 14, borderRadius: 24, backgroundColor: CREAM, borderBottomWidth: 6, borderColor: EDGE, gap: 12 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 92,
    padding: 12,
    borderRadius: 24,
    backgroundColor: CREAM,
    borderBottomWidth: 6,
    borderColor: EDGE,
  },
  cardHot: { borderWidth: 3, borderBottomWidth: 7, borderColor: GOLD },
  badge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
    borderBottomWidth: 6,
    borderBottomColor: "rgba(0,0,0,0.22)",
  },
  badgeEmoji: { fontSize: 32, lineHeight: 40 },
  cardText: { flex: 1, gap: 2 },
  cardTitle: { fontFamily: "Fredoka_700Bold", fontSize: 20, color: INK },
  cardDesc: { fontFamily: "Fredoka_600SemiBold", fontSize: 14, lineHeight: 18, color: SOFT },
  stand: { alignSelf: "flex-start", marginTop: 4, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, backgroundColor: NAVY },
  standText: { fontFamily: "Fredoka_600SemiBold", fontSize: 12, color: "#FFFFFF" },
  go: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: "#56C23F", borderBottomWidth: 4, borderBottomColor: "#2F8F2A" },
  goText: { fontFamily: "Fredoka_700Bold", fontSize: 28, lineHeight: 32, color: "#FFFFFF", marginTop: -2 },
});
