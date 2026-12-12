// Datei: components/online/online-look.tsx
//
// Look für den Bereich „Online“ (Schalter NEW_ONLINE_LOOK, siehe JUICE.md):
// Hintergrund aus der Low-Poly-Pfad-Karte (weichgezeichnet), Navy-Kopfleiste statt Holzschild,
// Creme-Karten mit 3D-Kante unten, Blau als Online-Farbe, eigene Low-Poly-Symbole statt Emoji
// (assets/online, gezeichnet mit tools/online-icons.ps1).
//
// Ablauf (Nutzer, 12.12.): Startschirm → Online → „Spielen“ auf der Tages-Karte startet sofort,
// ohne Auswahlblatt. Freund/Regeln nur über „Freund wählen“ bzw. das ⓘ.

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image, type ImageSource } from "expo-image";
import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useShell } from "@/components/nav/shell-context";
import { press, tapHaptic } from "@/components/ui/press";
import { type AreaKey } from "@/constants/areas";
import { sfx } from "@/utils/sfx";

const INK = "#33313F";
const SOFT = "#5E5869";
const CREAM = "#FFF8E6";
const EDGE = "#CFBB8C";
const GOLD = "#FFC83A";
const NAVY = "#3E4D72";
const NAVY_EDGE = "#28344F";
const BLUE = "#3D82D9";
const BLUE_EDGE = "#245E9E";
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

/** Kurzer Federdruck beim Antippen (wie die Knöpfe auf dem Startschirm). */
function usePush() {
  const [v] = useState(() => new Animated.Value(1));
  const to = (n: number) => Animated.spring(v, { toValue: n, speed: 40, bounciness: n === 1 ? 12 : 0, useNativeDriver: true }).start();
  return { style: { transform: [{ scale: v }] }, in: () => to(0.96), out: () => to(1), hoverIn: () => to(1.02) };
}

/** Bühne: Pfad-Karte (Welt 6, Burg und Berge) weichgezeichnet als Hintergrund, darauf der Inhalt. */
export function OnlineScene({ scrollKey, area, children }: { scrollKey: string; area: AreaKey; children: ReactNode }) {
  const shell = useShell();
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const topSignal = shell.topSignal[area];
  useEffect(() => {
    ref.current?.scrollTo({ y: 0, animated: false });
  }, [topSignal, scrollKey]);
  return (
    <View style={styles.screen}>
      <Image source={require("@/assets/pfad/karte-1.jpg")} contentFit="cover" contentPosition="top" blurRadius={2} style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
      <View pointerEvents="none" style={styles.wash} />
      <ScrollView
        ref={ref}
        contentContainerStyle={[styles.content, { paddingBottom: (shell.inShell ? shell.bottomInset : 0) + 24 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </View>
  );
}

/** Kopfleiste (56 pt): Zurück · Titel · Spitzname · ⓘ. */
export function OnlineHeader({
  title,
  onBack,
  backLabel,
  name,
  nameLabel,
  onName,
  onInfo,
  infoLabel,
}: {
  title: string;
  onBack: () => void;
  backLabel: string;
  name?: string | null;
  nameLabel?: string;
  onName?: () => void;
  onInfo?: () => void;
  infoLabel?: string;
}) {
  const tap = (fn?: () => void) => () => {
    sfx("tap");
    tapHaptic();
    fn?.();
  };
  return (
    <View style={styles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel={backLabel} onPress={tap(onBack)} style={({ pressed }) => [styles.hBtn, pressed && press.pressed]}>
        <MaterialCommunityIcons name="arrow-left" size={28} color="#FFFFFF" />
      </Pressable>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit style={styles.hTitle}>
        {title}
      </Text>
      {name != null && onName ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${nameLabel ?? ""}: ${name}`}
          hitSlop={{ top: 6, bottom: 6 }}
          onPress={tap(onName)}
          style={({ pressed }) => [styles.namePill, pressed && press.pressed]}
        >
          <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.nameText}>
            {name}
          </Text>
          <MaterialCommunityIcons name="pencil" size={14} color={INK} />
        </Pressable>
      ) : null}
      {onInfo ? (
        <Pressable accessibilityRole="button" accessibilityLabel={infoLabel} onPress={tap(onInfo)} style={({ pressed }) => [styles.hBtn, pressed && press.pressed]}>
          <MaterialCommunityIcons name="information-outline" size={26} color="#FFFFFF" />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Blauer 3D-Knopf (Online-Farbe). */
function PlayButton({ label, onPress }: { label: string; onPress: () => void }) {
  const p = usePush();
  return (
    <Animated.View style={p.style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPressIn={p.in}
        onPressOut={p.out}
        onHoverIn={p.hoverIn}
        onHoverOut={p.out}
        onPress={() => {
          sfx("tap");
          tapHaptic();
          onPress();
        }}
        style={styles.play}
      >
        <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.playText}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

/** Highlight-Karte „Parcours des Tages“: Symbol, Titel, Restzeit, Bestwert, direkter „Spielen“-Knopf. */
export function DailyCard({
  title,
  task,
  left,
  best,
  playLabel,
  friendLabel,
  onPlay,
  onFriend,
}: {
  title: string;
  task: string;
  left: string;
  best: string;
  playLabel: string;
  friendLabel: string;
  onPlay: () => void;
  onFriend: () => void;
}) {
  return (
    <View style={styles.daily}>
      <View style={styles.dailyRow}>
        <Image source={ONLINE_ICONS.ziel} style={styles.icon48} accessibilityIgnoresInvertColors />
        <View style={styles.flex}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} numberOfLines={2} style={styles.dailyTitle}>
            {title}
          </Text>
          <Text maxFontSizeMultiplier={1.2} numberOfLines={2} style={styles.dailyTask}>
            {task}
          </Text>
        </View>
        <PlayButton label={playLabel} onPress={onPlay} />
      </View>
      <View style={styles.dailyFoot}>
        <View style={styles.goldPill}>
          <MaterialCommunityIcons name="clock-outline" size={14} color={INK} />
          <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.goldText}>
            {left}
          </Text>
        </View>
        <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.bestText}>
          {best}
        </Text>
        <View style={styles.flex} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={friendLabel}
          hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
          onPress={() => {
            sfx("tap");
            tapHaptic();
            onFriend();
          }}
          style={({ pressed }) => [styles.friendLink, pressed && press.pressed]}
        >
          <MaterialCommunityIcons name="account-multiple-plus" size={16} color={BLUE_EDGE} />
          <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.friendLinkText}>
            {friendLabel}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Kompakte Modus-Karte: Symbol, Titel, Stand von heute, Pfeil. */
export function CompactCard({ icon, title, stand, a11y, onPress }: { icon: ImageSource; title: string; stand: string; a11y: string; onPress: () => void }) {
  const p = usePush();
  return (
    <Animated.View style={p.style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={a11y}
        onPressIn={p.in}
        onPressOut={p.out}
        onHoverIn={p.hoverIn}
        onHoverOut={p.out}
        onPress={() => {
          sfx("tap");
          tapHaptic();
          onPress();
        }}
        style={styles.compact}
      >
        <Image source={icon} style={styles.icon44} accessibilityIgnoresInvertColors />
        <View style={styles.flex}>
          <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.compactTitle}>
            {title}
          </Text>
          <View style={styles.stand}>
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.standText}>
              {stand}
            </Text>
          </View>
        </View>
        <View style={styles.chev}>
          <MaterialCommunityIcons name="chevron-right" size={26} color="#FFFFFF" />
        </View>
      </Pressable>
    </Animated.View>
  );
}

/** Bereichs-Karte (Freunde, Rangliste): Symbol und Name, optional roter Punkt. */
export function AreaCard({ icon, title, dot, a11y, onPress }: { icon: ImageSource; title: string; dot?: boolean; a11y: string; onPress: () => void }) {
  const p = usePush();
  return (
    <Animated.View style={[styles.flex, p.style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={a11y}
        onPressIn={p.in}
        onPressOut={p.out}
        onHoverIn={p.hoverIn}
        onHoverOut={p.out}
        onPress={() => {
          sfx("tap");
          tapHaptic();
          onPress();
        }}
        style={styles.area}
      >
        <Image source={icon} style={styles.icon40} accessibilityIgnoresInvertColors />
        <Text maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit style={styles.areaTitle}>
          {title}
        </Text>
        {dot ? <View style={styles.dot} /> : null}
      </Pressable>
    </Animated.View>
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
      <Image source={icon} style={styles.icon44} accessibilityIgnoresInvertColors />
      <View style={styles.flex}>
        <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.optionTitle}>
          {title}
        </Text>
        <Text maxFontSizeMultiplier={1.2} numberOfLines={2} style={styles.optionDesc}>
          {desc}
        </Text>
      </View>
      <MaterialCommunityIcons name="play" size={26} color="#FFFFFF" />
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

/** Creme-Fläche für Inhalte, die ihr eigenes Aussehen mitbringen (Freunde, Rangliste). */
export function OnlinePanel({ children }: { children: ReactNode }) {
  return <View style={styles.panel}>{children}</View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#6FB3E8" },
  wash: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(30,60,110,0.18)" },
  content: { paddingHorizontal: 16, paddingTop: 12, gap: 12 },
  flex: { flex: 1 },
  icon48: { width: 48, height: 48 },
  icon44: { width: 44, height: 44 },
  icon40: { width: 40, height: 40 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 56,
    paddingHorizontal: 4,
    borderRadius: 18,
    backgroundColor: NAVY,
    borderBottomWidth: 4,
    borderBottomColor: NAVY_EDGE,
  },
  hBtn: { width: 48, height: 48, alignItems: "center", justifyContent: "center", borderRadius: 14 },
  hTitle: { flex: 1, fontFamily: FONT_BOLD, fontSize: 22, color: "#FFFFFF", letterSpacing: 1 },
  namePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    maxWidth: 136,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: CREAM,
    borderBottomWidth: 3,
    borderBottomColor: EDGE,
  },
  nameText: { flexShrink: 1, fontFamily: FONT_SEMI, fontSize: 14, color: INK },

  daily: {
    gap: 10,
    padding: 12,
    borderRadius: 20,
    backgroundColor: CREAM,
    borderWidth: 3,
    borderColor: BLUE,
    borderBottomWidth: 6,
    borderBottomColor: BLUE_EDGE,
  },
  dailyRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dailyTitle: { fontFamily: FONT_BOLD, fontSize: 18, lineHeight: 22, color: INK },
  dailyTask: { fontFamily: FONT_SEMI, fontSize: 13, lineHeight: 17, color: SOFT },
  dailyFoot: { flexDirection: "row", alignItems: "center", gap: 8 },
  goldPill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: GOLD },
  goldText: { fontFamily: FONT_BOLD, fontSize: 13, color: INK },
  bestText: { fontFamily: FONT_BOLD, fontSize: 13, color: INK },
  friendLink: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4 },
  friendLinkText: { fontFamily: FONT_SEMI, fontSize: 13, color: BLUE_EDGE, textDecorationLine: "underline" },
  play: {
    minWidth: 88,
    height: 50,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: BLUE,
    borderBottomWidth: 5,
    borderBottomColor: BLUE_EDGE,
  },
  playText: { fontFamily: FONT_BOLD, fontSize: 18, color: "#FFFFFF" },

  compact: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 68,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: CREAM,
    borderBottomWidth: 5,
    borderBottomColor: EDGE,
  },
  compactTitle: { fontFamily: FONT_BOLD, fontSize: 17, color: INK },
  chev: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: BLUE, borderBottomWidth: 3, borderBottomColor: BLUE_EDGE },

  areaRow: { flexDirection: "row", gap: 12 },
  area: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 60,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: CREAM,
    borderBottomWidth: 5,
    borderBottomColor: EDGE,
  },
  areaTitle: { flexShrink: 1, fontFamily: FONT_BOLD, fontSize: 16, color: INK },
  dot: { position: "absolute", top: 6, right: 8, width: 12, height: 12, borderRadius: 6, backgroundColor: "#E2483D", borderWidth: 2, borderColor: "#FFFFFF" },

  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 64,
    padding: 10,
    borderRadius: 18,
    backgroundColor: BLUE,
    borderBottomWidth: 5,
    borderBottomColor: BLUE_EDGE,
  },
  optionTitle: { fontFamily: FONT_BOLD, fontSize: 17, color: "#FFFFFF" },
  optionDesc: { fontFamily: FONT_SEMI, fontSize: 13, lineHeight: 17, color: "#EAF2FF" },

  rule: { flexDirection: "row", alignItems: "center", gap: 10 },
  ruleBadge: { minWidth: 40, height: 32, paddingHorizontal: 6, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: GOLD },
  ruleBadgeText: { fontFamily: FONT_BOLD, fontSize: 16, color: INK },
  ruleText: { flex: 1, fontFamily: FONT_SEMI, fontSize: 15, color: INK },

  panel: { padding: 14, borderRadius: 20, backgroundColor: CREAM, borderBottomWidth: 5, borderColor: EDGE, gap: 12 },
  stand: { alignSelf: "flex-start", marginTop: 3, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, backgroundColor: NAVY },
  standText: { fontFamily: FONT_SEMI, fontSize: 12, color: "#FFFFFF" },
});

/** Zeile mit zwei Bereichs-Karten nebeneinander. */
export const areaRowStyle = styles.areaRow;
