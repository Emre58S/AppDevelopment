// Datei: components/nav/wood-tab-bar.tsx — Holz-Reiterleiste unten: Pfad · Trickwurf · Online · Regal
//
// Nach dem Entwurf des Nutzers (13.12.): dunkle Holzleiste, jeder Reiter ein Holzbrett mit Symbol und Namen,
// der gewählte hell (wie die Bretter im Regal) und etwas angehoben. Ein roter Punkt zeigt, wo etwas wartet.

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { Animated, type ImageStyle, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tapHaptic } from "@/components/ui/press";
import { useAppSettings, useI18n } from "@/providers/app-settings";
import { sfx } from "@/utils/sfx";

export type MainTab = "pfad" | "trick" | "online" | "regal";
export const MAIN_TABS: readonly MainTab[] = ["pfad", "trick", "online", "regal"];

/** Höhe der Leiste über dem unteren Sicherheitsabstand. */
export const WOOD_TAB_BAR = 66;

const WOOD_BUTTON = require("@/assets/online/entwurf/knopf-holz.png");
const LIGHT_PLANK = require("@/assets/online/entwurf/brett-breit.png");
const INK = "#4A2B14";
const CREAM = "#FFF1D6";

const ICONS: Record<MainTab, keyof typeof MaterialCommunityIcons.glyphMap> = {
  pfad: "map-marker-path",
  trick: "vector-curve",
  online: "earth",
  regal: "bookshelf",
};
const COLORS: Record<MainTab, string> = { pfad: "#3E9B35", trick: "#D9472F", online: "#2F6FC0", regal: "#C98F14" };

function Tab({ tab, on, dot, onPress }: { tab: MainTab; on: boolean; dot: boolean; onPress: () => void }) {
  const { t } = useI18n();
  const { reduceMotion } = useAppSettings();
  const [lift] = useState(() => new Animated.Value(on ? 1 : 0));
  useEffect(() => {
    Animated.spring(lift, { toValue: on ? 1 : 0, speed: 16, bounciness: reduceMotion ? 0 : 10, useNativeDriver: true }).start();
  }, [lift, on, reduceMotion]);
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
      style={styles.tab}
    >
      <Animated.View style={[styles.tabInner, { transform: [{ translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -7] }) }] }]}>
        <Image source={on ? LIGHT_PLANK : WOOD_BUTTON} contentFit="fill" style={StyleSheet.absoluteFill as ImageStyle} accessibilityIgnoresInvertColors />
        <MaterialCommunityIcons name={ICONS[tab]} size={22} color={on ? COLORS[tab] : CREAM} style={on ? undefined : styles.shadow} />
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.label, on ? styles.labelOn : styles.shadow]}>
          {label}
        </Text>
        {dot ? <View style={styles.dot} /> : null}
      </Animated.View>
    </Pressable>
  );
}

export function WoodTabBar({ active, dots, onSelect }: { active: MainTab; dots: Partial<Record<MainTab, boolean>>; onSelect: (tab: MainTab) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View accessibilityRole="tablist" style={[styles.bar, { height: WOOD_TAB_BAR + insets.bottom, paddingBottom: insets.bottom + 6 }]}>
      {MAIN_TABS.map((tab) => (
        <Tab key={tab} tab={tab} on={tab === active} dot={!!dots[tab]} onPress={() => onSelect(tab)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 4,
    paddingHorizontal: 6,
    backgroundColor: "#6B4321",
    borderTopWidth: 4,
    borderTopColor: "#4A2B14",
    zIndex: 5,
  },
  tab: { flex: 1, height: WOOD_TAB_BAR - 14 },
  tabInner: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 6, paddingBottom: 2 },
  label: { fontFamily: "Fredoka_700Bold", fontSize: 13, color: CREAM, marginTop: -1 },
  labelOn: { color: INK },
  shadow: { textShadowColor: "rgba(40,20,5,0.6)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1 },
  dot: { position: "absolute", top: -3, right: 2, width: 12, height: 12, borderRadius: 6, backgroundColor: "#E2483D", borderWidth: 2, borderColor: "#FFFFFF" },
});
