// Datei: components/nav/wood-tab-bar.tsx — Holz-Reiterleiste unten: Pfad · Trickwurf · Online · Regal
//
// 1:1 nach dem Entwurf des Nutzers (13.12.): eine durchgehende Holzleiste, durch dunkle Fugen in vier Felder
// geteilt; in jedem Feld das Symbol links neben dem Namen, beide hell (cremefarben) mit dunklem Schatten. Der gewählte
// Reiter ist ein helleres, orange-braunes Brett mit runden oberen Ecken, das etwas über die Leiste hinausragt; sein
// Symbol leuchtet golden. Symbole: Weg mit Fähnchen, gepunktete Flugbahn mit Ball, Globus mit „VS“, Pokal.

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tapHaptic } from "@/components/ui/press";
import { useI18n } from "@/providers/app-settings";
import { sfx } from "@/utils/sfx";

export type MainTab = "pfad" | "trick" | "online" | "regal";
export const MAIN_TABS: readonly MainTab[] = ["pfad", "trick", "online", "regal"];

/** Höhe der Leiste über dem unteren Sicherheitsabstand. */
export const WOOD_TAB_BAR = 54;
/** So weit ragt das gewählte Brett über die Leiste. */
const RAISE = 6;

const CREAM = "#F7EBD3";
const GOLD = "#F5B82A";
const SHADOW = "rgba(60,32,10,0.75)";

/** Gepunktete Flugbahn mit Ball (wie im Entwurf), aus kleinen Punkten gelegt. */
function TrickIcon({ color }: { color: string }) {
  const dots = [
    [1, 19],
    [3.5, 14.5],
    [6.5, 10.5],
    [10, 7.5],
    [13.5, 5.5],
  ];
  return (
    <View style={styles.trickIcon}>
      {dots.map(([x, y]) => (
        <View key={`${x}`} style={[styles.trickDot, { left: x, top: y, backgroundColor: color }]} />
      ))}
      <View style={[styles.trickBall, { borderColor: color }]}>
        <View style={[styles.trickSeam, { backgroundColor: color }]} />
      </View>
    </View>
  );
}

function TabIcon({ tab, on }: { tab: MainTab; on: boolean }) {
  const color = on ? GOLD : CREAM;
  if (tab === "trick") return <TrickIcon color={color} />;
  if (tab === "online")
    return (
      <View>
        <MaterialCommunityIcons name="web" size={23} color={color} style={styles.shadow} />
        <Text allowFontScaling={false} style={[styles.vs, { color }]}>
          VS
        </Text>
      </View>
    );
  return <MaterialCommunityIcons name={tab === "pfad" ? "map-marker-path" : "trophy"} size={22} color={color} style={styles.shadow} />;
}

function Tab({ tab, on, dot, last, onPress }: { tab: MainTab; on: boolean; dot: boolean; last: boolean; onPress: () => void }) {
  const { t } = useI18n();
  const label = t(`nav.${tab}`);
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={() => {
        sfx("tap");
        tapHaptic();
        onPress();
      }}
      style={[styles.tab, !last && !on && styles.groove]}
    >
      {on && (
        <LinearGradient colors={["#E6AC6A", "#D39251", "#C4823F"]} style={styles.raised}>
          <View style={styles.raisedShine} />
        </LinearGradient>
      )}
      <View style={styles.content}>
        <TabIcon tab={tab} on={on} />
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={styles.label}>
          {label}
        </Text>
      </View>
      {dot ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

export function WoodTabBar({ active, dots, onSelect }: { active: MainTab; dots: Partial<Record<MainTab, boolean>>; onSelect: (tab: MainTab) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View accessibilityRole="tablist" style={[styles.bar, { height: WOOD_TAB_BAR + insets.bottom }]}>
      <LinearGradient colors={["#B98049", "#A86F3C", "#985F31"]} style={StyleSheet.absoluteFill} />
      {/* helle Kante oben, wie ein Brett */}
      <View style={styles.topLight} />
      <View style={[styles.row, { height: WOOD_TAB_BAR }]}>
        {MAIN_TABS.map((tab, i) => (
          <Tab key={tab} tab={tab} on={tab === active} dot={!!dots[tab]} last={i === MAIN_TABS.length - 1} onPress={() => onSelect(tab)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, borderTopWidth: 2, borderTopColor: "#6E4220", zIndex: 5 },
  topLight: { position: "absolute", left: 0, right: 0, top: 0, height: 2, backgroundColor: "rgba(255,214,160,0.45)" },
  row: { flexDirection: "row" },
  tab: { flex: 1, alignItems: "center", justifyContent: "center" },
  // dunkle Fuge mit heller Kante rechts davon
  groove: { borderRightWidth: 2, borderRightColor: "#6E4220" },
  raised: {
    position: "absolute",
    left: 1,
    right: 1,
    top: -RAISE - 2,
    bottom: 0,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: "#7A4A22",
  },
  raisedShine: { position: "absolute", left: 6, right: 6, top: 2, height: 2, borderRadius: 1, backgroundColor: "rgba(255,236,200,0.6)" },
  content: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingHorizontal: 5, marginTop: -2 },
  label: {
    flexShrink: 1,
    fontFamily: "Fredoka_700Bold",
    fontSize: 15,
    color: CREAM,
    textShadowColor: SHADOW,
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 1,
  },
  shadow: { textShadowColor: SHADOW, textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 1 },
  vs: { position: "absolute", right: -5, bottom: -3, fontFamily: "Fredoka_700Bold", fontSize: 9, textShadowColor: SHADOW, textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1 },
  trickIcon: { width: 22, height: 22 },
  trickDot: { position: "absolute", width: 2.6, height: 2.6, borderRadius: 1.3 },
  trickBall: { position: "absolute", right: 0, top: 0, width: 9, height: 9, borderRadius: 4.5, borderWidth: 1.6, alignItems: "center", justifyContent: "center" },
  trickSeam: { width: 1.4, height: 5, borderRadius: 1, transform: [{ rotate: "35deg" }] },
  dot: { position: "absolute", top: 3, right: 6, width: 11, height: 11, borderRadius: 6, backgroundColor: "#E2483D", borderWidth: 2, borderColor: "#FFFFFF" },
});
