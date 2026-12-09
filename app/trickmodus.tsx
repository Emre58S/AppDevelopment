// Datei: app/trickmodus.tsx — Ortsauswahl im neuen Entwurfs-Look (Frame „04 Trickmodus“)
//
// Testweise nur das Aussehen (Nutzer): Der Hinterhof öffnet das Test-Level, die
// anderen Orte sind noch nicht gebaut. Der bisherige Trickmodus (app/tricks.tsx)
// bleibt unverändert.
//
// Bewegung: Kopf und Karten fliegen ein, Karten heben sich beim Antippen, gesperrte
// wackeln, beim Öffnen zoomt das Bild des Orts ins Level. „Weniger Bewegung“: nichts davon.

import { Feather, FontAwesome } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Easing, type GestureResponderEvent, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tapHaptic } from "@/components/ui/press";
import { getPreviewBest } from "@/game/preview-best";
import { type TranslationKey } from "@/i18n";
import { useAppSettings, useI18n } from "@/providers/app-settings";
import { goHome } from "@/utils/nav";
import { sfx } from "@/utils/sfx";
import { getTrickStars } from "@/utils/storage";

const BACKGROUND = require("../assets/book/hintergrund.png");

const NAVY = "#3E4D72";
const NAVY_DARK = "#232E4B";
const INK = "#33303F";
const CREAM = "#FFF8E6";
const GOLD = "#FFC83A";
const GREEN = "#56C23F";
/** Himmel des Hinterhofs – dorthin blendet der Zoom. */
const SKY = "#8CCBEF";

type Place = { name: TranslationKey; image: number; href?: "/runde?mode=trick&level=99" | "/runde?mode=trick&level=98" };
const PLACES: Place[] = [
  { name: "world.backyard", image: require("../assets/tricks/hinterhof.png"), href: "/runde?mode=trick&level=99" },
  { name: "world.backyardSeries", image: require("../assets/tricks/hinterhof.png"), href: "/runde?mode=trick&level=98" },
  { name: "world.kitchen", image: require("../assets/tricks/kueche.png") },
  { name: "world.school", image: require("../assets/tricks/schulhof.png") },
  { name: "world.park", image: require("../assets/tricks/stadtpark.png") },
];
/** Sterne je Ort wie im Entwurf. */
const PER_PLACE = 6;

/** Fliegt beim Öffnen von `from` (Punkte) herein. */
function Enter({ x = 0, y = 0, delay = 0, style, children }: { x?: number; y?: number; delay?: number; style?: object; children: ReactNode }) {
  const { reduceMotion } = useAppSettings();
  const [v] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  useEffect(() => {
    if (reduceMotion) return;
    Animated.timing(v, { toValue: 1, duration: 420, delay, easing: Easing.out(Easing.back(1.3)), useNativeDriver: true }).start();
  }, [v, delay, reduceMotion]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1] }),
          transform: [
            { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [x, 0] }) },
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [y, 0] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

function PlaceCard({ place, got, onOpen, onLocked }: { place: Place; got: number; onOpen: (event: GestureResponderEvent) => void; onLocked: () => void }) {
  const { t } = useI18n();
  const { reduceMotion } = useAppSettings();
  const open = !!place.href;
  const [down] = useState(() => new Animated.Value(1));
  const [lift] = useState(() => new Animated.Value(0));
  const [shake] = useState(() => new Animated.Value(0));
  const spring = (toValue: number) => Animated.spring(down, { toValue, speed: 40, bounciness: toValue === 1 ? 12 : 0, useNativeDriver: true }).start();
  const highlight = (toValue: number) => Animated.timing(lift, { toValue, duration: toValue ? 110 : 220, useNativeDriver: true }).start();
  const wiggle = () => {
    if (reduceMotion) return;
    shake.setValue(0);
    Animated.timing(shake, { toValue: 1, duration: 380, easing: Easing.linear, useNativeDriver: true }).start();
  };
  const sideways = shake.interpolate({ inputRange: [0, 0.15, 0.35, 0.55, 0.75, 1], outputRange: [0, -10, 9, -6, 4, 0] });
  const grow = lift.interpolate({ inputRange: [0, 1], outputRange: [1, open && !reduceMotion ? 1.025 : 1] });

  return (
    <Animated.View style={{ transform: [{ translateX: sideways }, { scale: Animated.multiply(down, grow) }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !open }}
        accessibilityLabel={`${t(place.name)}, ${got} / ${PER_PLACE} ${t("common.stars")}${open ? "" : `, ${t("tricks.locked")}`}`}
        onHoverIn={() => highlight(1)}
        onHoverOut={() => highlight(0)}
        onPressIn={() => {
          highlight(1);
          spring(0.96);
        }}
        onPressOut={() => {
          highlight(0);
          spring(1);
        }}
        onPress={(event) => {
          sfx("tap");
          tapHaptic();
          if (open) onOpen(event);
          else {
            wiggle();
            onLocked();
          }
        }}
        style={[styles.card, open ? styles.openCard : styles.lockedCard]}
      >
        <Image source={place.image} contentFit="cover" style={styles.thumb} />
        <View style={styles.flex}>
          <Text numberOfLines={2} style={styles.name}>
            {t(place.name)}
          </Text>
          <View style={styles.count}>
            {open && <FontAwesome name="star" size={18} color={GOLD} />}
            <Text style={styles.countText}>
              {got} / {PER_PLACE}
            </Text>
          </View>
        </View>
        {!open && <FontAwesome name="lock" size={28} color="#6B7082" />}
        {/* Haken erst, wenn der Ort geschafft ist – sonst tippt man einfach auf die Karte */}
        {open && got > 0 && (
          <View style={styles.badge}>
            <FontAwesome name="check" size={18} color="#FFFFFF" />
          </View>
        )}
        <Animated.View pointerEvents="none" style={[styles.shine, { opacity: Animated.multiply(lift, 0.22) }]} />
      </Pressable>
    </Animated.View>
  );
}

export default function TrickModeScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { reduceMotion } = useAppSettings();
  const window = useWindowDimensions();
  // Zoom ins Level: das Ortsbild wächst von der Karte über den ganzen Schirm
  const [zoom] = useState(() => new Animated.Value(0));
  const [zoomed, setZoomed] = useState<{ image: number; x: number; y: number; width: number; height: number; href: NonNullable<Place["href"]> } | null>(null);
  useEffect(() => {
    if (!zoomed) return;
    let clear: ReturnType<typeof setTimeout> | undefined;
    zoom.setValue(0);
    const grow = Animated.timing(zoom, { toValue: 1, duration: 460, easing: Easing.in(Easing.quad), useNativeDriver: true });
    grow.start(({ finished }) => {
      if (!finished) return;
      router.push(zoomed.href);
      // erst wegräumen, wenn das Level darüber liegt (sonst blitzt die Auswahl auf)
      clear = setTimeout(() => setZoomed(null), 450);
    });
    return () => {
      grow.stop();
      clearTimeout(clear);
    };
  }, [zoomed, zoom]);
  const [stars, setStars] = useState(0);
  const [best, setBest] = useState(getPreviewBest);
  /** Zählt Tipps auf gesperrte Orte; 0 = Hinweis aus. */
  const [soon, setSoon] = useState(0);
  useEffect(() => {
    if (!soon) return;
    const id = setTimeout(() => setSoon(0), 2600);
    return () => clearTimeout(id);
  }, [soon]);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setBest(getPreviewBest());
      getTrickStars()
        .then((all) => active && setStars(Object.values(all).reduce((a, b) => a + b, 0)))
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, []),
  );

  const openPlace = (place: Place, event: GestureResponderEvent) => {
    const href = place.href;
    if (!href || zoomed) return;
    if (reduceMotion) {
      router.push(href);
      return;
    }
    // Lage der Karte → daraus die Lage ihres Bilds (links, mit Rand)
    (event.currentTarget as unknown as { measureInWindow: (done: (x: number, y: number) => void) => void }).measureInWindow((x, y) => setZoomed({ image: place.image, x: x + 13, y: y + 13, width: 124, height: 80, href }));
  };
  const showSoon = () => {
    setSoon((n) => n + 1);
    AccessibilityInfo.announceForAccessibility(t("world.soon"));
  };
  const goBack = () => {
    sfx("tap");
    tapHaptic();
    if (router.canGoBack()) router.back();
    else goHome();
  };

  return (
    <View style={styles.screen}>
      <Image source={BACKGROUND} contentFit="cover" blurRadius={8} style={StyleSheet.absoluteFill} />
      <View style={[styles.column, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 18 }]}>
        <Enter y={-90}>
          <View style={styles.header}>
            <Pressable accessibilityRole="button" accessibilityLabel={t("common.back")} onPress={goBack} style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
              <Feather name="chevron-left" size={32} color={NAVY} />
            </Pressable>
            <View style={[styles.sign, styles.titleSign]}>
              <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={styles.title}>
                {t("world.title")}
              </Text>
            </View>
            <View style={styles.sign} accessible accessibilityLabel={`${stars} ${t("common.stars")}`}>
              <FontAwesome name="star" size={22} color={GOLD} />
              <Text allowFontScaling={false} style={styles.title}>
                {stars}
              </Text>
            </View>
          </View>
        </Enter>
        <Enter delay={120}>
          <Text style={styles.subtitle}>{t("world.subtitle")}</Text>
        </Enter>

        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {PLACES.map((place, i) => (
            <Enter key={place.name} x={window.width} delay={140 + i * 90}>
              <PlaceCard place={place} got={place.href ? best : 0} onOpen={(event) => openPlace(place, event)} onLocked={showSoon} />
            </Enter>
          ))}
        </ScrollView>

        <Enter y={90} delay={520}>
          <View style={styles.hint} accessibilityLiveRegion="polite">
            <FontAwesome name={soon ? "lock" : "star"} size={18} color={GOLD} />
            <Text style={styles.hintText}>{t(soon ? "world.soon" : "world.hint")}</Text>
          </View>
        </Enter>
      </View>

      {zoomed && (
        <View style={StyleSheet.absoluteFill}>
          <Animated.View
            style={{
              position: "absolute",
              left: zoomed.x,
              top: zoomed.y,
              width: zoomed.width,
              height: zoomed.height,
              borderRadius: 13,
              overflow: "hidden",
              transform: [
                { translateX: zoom.interpolate({ inputRange: [0, 1], outputRange: [0, window.width / 2 - (zoomed.x + zoomed.width / 2)] }) },
                { translateY: zoom.interpolate({ inputRange: [0, 1], outputRange: [0, window.height / 2 - (zoomed.y + zoomed.height / 2)] }) },
                { scale: zoom.interpolate({ inputRange: [0, 1], outputRange: [1, Math.max(window.width / zoomed.width, window.height / zoomed.height) * 1.05] }) },
              ],
            }}
          >
            <Image source={zoomed.image} contentFit="cover" style={styles.fill} />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: SKY, opacity: zoom.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0, 0, 1] }) }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { width: "100%", height: "100%" },
  shine: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, borderRadius: 19, backgroundColor: "#FFFFFF" },
  screen: { flex: 1, backgroundColor: "#4F8FCB" },
  column: { flex: 1, width: "100%", maxWidth: 430, alignSelf: "center", paddingHorizontal: 16, gap: 12 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  back: {
    width: 54,
    height: 58,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: CREAM,
    borderBottomWidth: 6,
    borderColor: "#CFBB8C",
  },
  pressed: { transform: [{ scale: 0.97 }] },
  sign: {
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 24,
    backgroundColor: NAVY,
    borderBottomWidth: 7,
    borderColor: NAVY_DARK,
  },
  titleSign: { flex: 1 },
  title: { fontFamily: "Fredoka_700Bold", fontSize: 21, color: "#FFFFFF" },
  subtitle: {
    fontFamily: "Fredoka_600SemiBold",
    fontSize: 16,
    color: "#FFFFFF",
    textAlign: "center",
    textShadowColor: NAVY_DARK,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3,
  },
  list: { gap: 12, paddingHorizontal: 4, paddingVertical: 4 },
  card: { flexDirection: "row", alignItems: "center", gap: 14, padding: 10, paddingRight: 18, borderRadius: 22, borderWidth: 3, borderBottomWidth: 9 },
  openCard: { backgroundColor: CREAM, borderColor: GOLD, borderBottomColor: "#CFA94A" },
  lockedCard: { backgroundColor: "#D5D8E0", borderColor: "#FFFFFF", borderBottomColor: "#8D91A2" },
  thumb: { width: 124, height: 80, borderRadius: 13 },
  flex: { flex: 1, gap: 6 },
  name: { fontFamily: "Fredoka_700Bold", fontSize: 18, color: INK },
  count: { flexDirection: "row", alignItems: "center", gap: 6 },
  countText: { fontFamily: "Fredoka_600SemiBold", fontSize: 17, color: INK },
  badge: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: GREEN, borderWidth: 3, borderColor: "#FFFFFF" },
  hint: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 24, backgroundColor: NAVY },
  hintText: { flex: 1, fontFamily: "Fredoka_600SemiBold", fontSize: 14, color: "#FFFFFF", textAlign: "center" },
});
