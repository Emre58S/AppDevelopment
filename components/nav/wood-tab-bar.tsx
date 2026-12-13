// Datei: components/nav/wood-tab-bar.tsx — Holz-Reiterleiste unten: Pfad · Trickwurf · Online · Regal
//
// 1:1 aus dem Entwurf des Nutzers (14.12.): Holz, Fugen, das gewählte hellere Brett und die Symbole sind aus dem Bild
// ausgeschnitten (tools/reiter-bilder.ps1 → assets/nav). Die Leiste reicht bis ganz nach unten (auch unter den
// Rand am iPhone). Symbol links neben dem Namen, beide cremefarben mit dunklem Schatten; im gewählten Reiter
// leuchtet das Symbol golden. Den Pokal zeichnet die App (Gold auf hellem Holz ließ sich nicht sauber freistellen).

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { type ImageStyle, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tapHaptic } from "@/components/ui/press";
import { useI18n } from "@/providers/app-settings";
import { sfx } from "@/utils/sfx";

export type MainTab = "pfad" | "trick" | "online" | "regal";
export const MAIN_TABS: readonly MainTab[] = ["pfad", "trick", "online", "regal"];

/** Höhe der Leiste über dem unteren Sicherheitsabstand (Entwurf: 38 von 90 Bildpunkten je Feld). */
export const WOOD_TAB_BAR = 46;
/** So weit ragt das gewählte Brett über die Leiste (Entwurf: 7 Bildpunkte). */
const RAISE = 8;

const ART = {
  field: require("@/assets/nav/reiter-feld.png"),
  on: require("@/assets/nav/reiter-an.png"),
  pfad: require("@/assets/nav/reiter-pfad.png"),
  trick: require("@/assets/nav/reiter-trick.png"),
  online: require("@/assets/nav/reiter-online.png"),
};

const CREAM = "#F6E8CC";
const GOLD = "#F7B928";
const SHADOW = "rgba(70,36,12,0.8)";

function TabIcon({ tab, on }: { tab: MainTab; on: boolean }) {
  const color = on ? GOLD : CREAM;
  if (tab === "regal") return <MaterialCommunityIcons name="trophy" size={27} color={color} style={styles.shadow} />;
  // Seitenverhältnis wie im Entwurf ausgeschnitten
  const size = { pfad: [29, 30], trick: [24, 26], online: [28, 31] }[tab];
  return (
    <View>
      {/* dunkler Schatten wie im Entwurf: dasselbe Symbol braun, 1 Punkt tiefer */}
      <Image source={ART[tab]} tintColor={SHADOW} contentFit="contain" style={[{ width: size[0], height: size[1] } as ImageStyle, styles.iconShadow]} />
      <Image source={ART[tab]} tintColor={color} contentFit="contain" style={{ width: size[0], height: size[1] } as ImageStyle} />
    </View>
  );
}

function Tab({ tab, on, dot, height, onPress }: { tab: MainTab; on: boolean; dot: boolean; height: number; onPress: () => void }) {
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
      style={[styles.tab, { height }]}
    >
      <Image source={ART.field} contentFit="fill" style={StyleSheet.absoluteFill as ImageStyle} />
      {on && <Image source={ART.on} contentFit="fill" style={[styles.raised, { top: -RAISE }] as ImageStyle[]} />}
      <View style={[styles.content, { height: WOOD_TAB_BAR }]}>
        <TabIcon tab={tab} on={on} />
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.label, tab === "trick" && styles.labelSmall]}>
          {label}
        </Text>
      </View>
      {dot ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

export function WoodTabBar({ active, dots, onSelect }: { active: MainTab; dots: Partial<Record<MainTab, boolean>>; onSelect: (tab: MainTab) => void }) {
  const insets = useSafeAreaInsets();
  const height = WOOD_TAB_BAR + insets.bottom;
  return (
    <View accessibilityRole="tablist" style={[styles.bar, { height }]}>
      {MAIN_TABS.map((tab) => (
        <Tab key={tab} tab={tab} on={tab === active} dot={!!dots[tab]} height={height} onPress={() => onSelect(tab)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", backgroundColor: "#A86F3C", zIndex: 5 },
  tab: { flex: 1 },
  raised: { position: "absolute", left: 0, right: 0, bottom: 0 },
  content: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 3, paddingHorizontal: 3, paddingTop: 2 },
  label: {
    flexShrink: 1,
    fontFamily: "Fredoka_700Bold",
    fontSize: 16,
    color: CREAM,
    textShadowColor: SHADOW,
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 1,
  },
  labelSmall: { fontSize: 13 },
  shadow: { textShadowColor: SHADOW, textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 1 },
  iconShadow: { position: "absolute", top: 1.5, left: 0 },
  dot: { position: "absolute", top: 2, right: 6, width: 11, height: 11, borderRadius: 6, backgroundColor: "#E2483D", borderWidth: 2, borderColor: "#FFFFFF" },
});
