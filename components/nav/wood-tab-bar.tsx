// Datei: components/nav/wood-tab-bar.tsx — Holz-Reiterleiste unten: Pfad · Trickwurf · Online · Regal
//
// 1:1 aus dem Entwurf des Nutzers (14.12., 756 × 1344): Holz, Fugen, das gewählte hellere Brett, die Symbole und der
// Pokal sind aus dem Bild ausgeschnitten (tools/reiter-bilder.ps1 → assets/nav). Alle Maße sind Bildpunkte im
// Entwurf mal k = Bildschirmbreite / 756 – flache Felder wie im Bild. Darunter geht das Holz bis an den unteren Rand
// (Sicherheitsabstand am iPhone). Die deutschen Namen sind ebenfalls aus dem Bild (schmaler als Fredoka); andere
// Sprachen zeigen Text, cremefarben mit dunklem Schatten wie im Entwurf.

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { type ImageStyle, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tapHaptic } from "@/components/ui/press";
import { useI18n } from "@/providers/app-settings";
import { sfx } from "@/utils/sfx";

export type MainTab = "pfad" | "trick" | "online" | "regal";
export const MAIN_TABS: readonly MainTab[] = ["pfad", "trick", "online", "regal"];

/** Entwurf: Feld 80 Bildpunkte hoch (y 1264..1344), gewähltes Brett 14 höher. */
const FIELD_H = 80;
const RAISE = 14;
const DESIGN_W = 756;

/** Höhe der Leiste ohne Sicherheitsabstand, für die Seiten darüber. */
export function woodTabBarHeight(width: number, bottomInset: number) {
  return Math.round(FIELD_H * (width / DESIGN_W) + Math.max(0, bottomInset - 14));
}

const ART = {
  field: require("@/assets/nav/reiter-feld.png"),
  on: require("@/assets/nav/reiter-an.png"),
  pfad: require("@/assets/nav/reiter-pfad.png"),
  trick: require("@/assets/nav/reiter-trick.png"),
  online: require("@/assets/nav/reiter-online.png"),
  regal: require("@/assets/nav/reiter-regal.png"),
};
/** Deutsche Schriftzüge aus dem Entwurf mit ihrer Größe (Bildpunkte). */
const LABEL_ART: Record<MainTab, { src: number; w: number; h: number }> = {
  pfad: { src: require("@/assets/nav/reiter-text-pfad.png"), w: 72, h: 52 },
  trick: { src: require("@/assets/nav/reiter-text-trick.png"), w: 120, h: 52 },
  online: { src: require("@/assets/nav/reiter-text-online.png"), w: 116, h: 52 },
  regal: { src: require("@/assets/nav/reiter-text-regal.png"), w: 94, h: 52 },
};
/** Größe der ausgeschnittenen Symbole im Entwurf (Bildpunkte). */
const ICON: Record<MainTab, [number, number]> = { pfad: [58, 58], trick: [52, 56], online: [60, 58], regal: [60, 68] };

const CREAM = "#F4E6CA";
const SHADOW = "#6B3E1C";

function Tab({ tab, on, dot, k, height, onPress }: { tab: MainTab; on: boolean; dot: boolean; k: number; height: number; onPress: () => void }) {
  const { t, lang } = useI18n();
  const label = t(`nav.${tab}`);
  const [iw, ih] = ICON[tab];
  const art = LABEL_ART[tab];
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
      {on && <Image source={ART.on} contentFit="fill" style={[styles.raised, { top: -RAISE * k }] as ImageStyle[]} />}
      <View style={[styles.content, { height: FIELD_H * k, gap: 4 * k, paddingHorizontal: 4 * k }]}>
        {tab === "regal" && on ? (
          // Pokal in Farbe, mit dem hellen Brett dahinter (nur auf dem gewählten Brett)
          <Image source={ART.regal} contentFit="contain" style={{ width: iw * k, height: ih * k }} />
        ) : tab === "regal" ? (
          <MaterialCommunityIcons name="trophy-outline" size={46 * k} color={CREAM} style={styles.shadow} />
        ) : (
          <View>
            <Image source={ART[tab]} tintColor={SHADOW} contentFit="contain" style={[{ width: iw * k, height: ih * k } as ImageStyle, styles.iconShadow]} />
            <Image source={ART[tab]} tintColor={CREAM} contentFit="contain" style={{ width: iw * k, height: ih * k }} />
          </View>
        )}
        {lang === "de" ? (
          <View>
            <Image source={art.src} tintColor={SHADOW} contentFit="contain" style={[{ width: art.w * k, height: art.h * k } as ImageStyle, styles.textShadow]} />
            <Image source={art.src} tintColor={CREAM} contentFit="contain" style={{ width: art.w * k, height: art.h * k }} />
          </View>
        ) : (
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[styles.label, { fontSize: 32 * k, textShadowOffset: { width: 0, height: 2.5 * k } }]}
          >
            {label}
          </Text>
        )}
      </View>
      {dot ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

export function WoodTabBar({ active, dots, onSelect }: { active: MainTab; dots: Partial<Record<MainTab, boolean>>; onSelect: (tab: MainTab) => void }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const k = width / DESIGN_W;
  const height = woodTabBarHeight(width, insets.bottom);
  return (
    <View accessibilityRole="tablist" style={[styles.bar, { height }]}>
      {MAIN_TABS.map((tab) => (
        <Tab key={tab} tab={tab} on={tab === active} dot={!!dots[tab]} k={k} height={height} onPress={() => onSelect(tab)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", backgroundColor: "#A86F3C", zIndex: 5 },
  tab: { flex: 1 },
  raised: { position: "absolute", left: 0, right: 0, bottom: 0 },
  content: { flexDirection: "row", alignItems: "center", justifyContent: "center" },
  label: { flexShrink: 1, fontFamily: "Fredoka_700Bold", color: CREAM, textShadowColor: SHADOW, textShadowRadius: 0 },
  shadow: { textShadowColor: SHADOW, textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 0 },
  iconShadow: { position: "absolute", top: 1.5, left: 0 },
  textShadow: { position: "absolute", top: 1.5, left: 0 },
  dot: { position: "absolute", top: 2, right: 6, width: 11, height: 11, borderRadius: 6, backgroundColor: "#E2483D", borderWidth: 2, borderColor: "#FFFFFF" },
});
