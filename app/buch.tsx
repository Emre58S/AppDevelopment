// Datei: app/buch.tsx — Sammelbuch als „Regal“ nach Entwurf (Nutzer, 13.12.), Low-Poly-Holz
//
// Oben ein Pergament-Schild im Holzrahmen: der gewählte Gegenstand schwebt als Spielmodell darüber, darunter
// Name, Fakt und „Gefunden“. Unten ein Holzregal mit einem Reiter je Tonne (Bio, Gelb, Rest, Papier, Glas,
// Sondermüll); im Fach alle Gegenstände dieser Tonne als Spielmodell – noch nicht entdeckte blass mit Schloss.
// Antippen zeigt den Gegenstand oben. Alle Werte kommen aus dem echten Spielstand. Maße: Punkte im Entwurf
// (378 breit), skaliert auf die Bildschirmbreite.

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Animated, Easing, type ImageStyle, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ItemPreview3D } from "@/components/game/item-preview";
import { tapHaptic } from "@/components/ui/press";
import { BOOK_IMAGES } from "@/constants/book-images";
import { ITEM_IMAGE_BG, ITEM_IMAGES } from "@/constants/item-images";
import { type Category, type Item, ITEMS } from "@/constants/items";
import { BinColors } from "@/constants/theme";
import { MEDAL_ICON, medalFor } from "@/game/mastery";
import { type TranslationKey } from "@/i18n";
import { BOOK_FACTS } from "@/i18n/book-facts";
import { useAppSettings, useI18n } from "@/providers/app-settings";
import { sfx } from "@/utils/sfx";
import { getCampaignStars, getItemStats, getLevelProgress, getNumber, type ItemStats, StorageKeys } from "@/utils/storage";

import { CATEGORY_BIN } from "./sammelbuch";

const BACKGROUND = require("../assets/book/hintergrund.png");
const AVATAR = require("../assets/start/spieler.png");
const W = 378;

/** Reiter: erst die drei Grund-Tonnen wie im Spiel, dann die freischaltbaren. */
const CATEGORY_ORDER: Category[] = ["Biomüll", "Gelber Sack", "Restmüll", "Papier", "Glas", "Sondermüll"];
const TAB_ICON: Record<Category, keyof typeof MaterialCommunityIcons.glyphMap> = {
  Biomüll: "sprout",
  "Gelber Sack": "recycle",
  Restmüll: "delete",
  Papier: "newspaper-variant",
  Glas: "bottle-wine",
  Sondermüll: "battery",
};

const WOOD = "#B07443";
const WOOD_DARK = "#6E4424";
const WOOD_LIGHT = "#C98B55";
const PARCHMENT = "#F7E9CC";
const INK = "#4A3424";
const ROPE = "#D8C08E";
const BLUE = "#3D82D9";
const BLUE_DARK = "#245E9E";

const TITLE = "Fredoka_700Bold";
const BODY = "Fredoka_600SemiBold";

/** Eigene Seite (Knopf „Regal“ auf dem Startschirm): ganzer Bildschirm mit Garten und Kopf. */
export default function BookScreen() {
  return <Shelf />;
}

/** In der Sammlung (Reiter „Sammelbuch“): ohne Kopf und Garten. */
export function BookInShelf() {
  return <Shelf embedded />;
}

/** Holzschild mit Nägeln (Titel oben, wie die Schilder im Pfad). */
function Banner({ text, s }: { text: string; s: number }) {
  return (
    <View style={[styles.row, { alignItems: "center" }]}>
      {/* Bandenden links und rechts */}
      <View style={[styles.tail, { width: 22 * s, height: 30 * s, marginRight: -10 * s, borderRadius: 4 * s, transform: [{ skewY: "-12deg" }] }]} />
      <View style={[styles.banner, { paddingHorizontal: 22 * s, height: 46 * s, borderRadius: 9 * s, borderBottomWidth: 5 * s }]}>
        <Text accessibilityRole="header" allowFontScaling={false} numberOfLines={1} style={[styles.bannerText, { fontSize: 27 * s }]}>
          {text}
        </Text>
        {[
          [true, true],
          [true, false],
          [false, true],
          [false, false],
        ].map(([left, top]) => (
          <View
            key={`${left}${top}`}
            style={[
              styles.nail,
              { width: 5 * s, height: 5 * s, borderRadius: 3 * s },
              left ? { left: 6 * s } : { right: 6 * s },
              top ? { top: 6 * s } : { bottom: 6 * s },
            ]}
          />
        ))}
      </View>
      <View style={[styles.tail, { width: 22 * s, height: 30 * s, marginLeft: -10 * s, borderRadius: 4 * s, transform: [{ skewY: "12deg" }] }]} />
    </View>
  );
}

/** Kleines Seilstück, mit dem das Pergament am Rahmen hängt. */
function Rope({ s, left, top, vertical }: { s: number; left: number; top: number; vertical?: boolean }) {
  return (
    <View
      pointerEvents="none"
      style={[styles.rope, { left: left * s, top: top * s, width: (vertical ? 9 : 16) * s, height: (vertical ? 16 : 9) * s, borderRadius: 5 * s }]}
    />
  );
}

function Shelf({ embedded = false }: { embedded?: boolean }) {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const s = Math.min(window.width, 520) / W;
  const { t, lang, itemName, itemFact } = useI18n();
  const { reduceMotion } = useAppSettings();

  const [stats, setStats] = useState<ItemStats>({});
  const [stars, setStars] = useState(0);
  const [xp, setXp] = useState(0);
  const [tab, setTab] = useState<Category>(CATEGORY_ORDER[0]);
  const [picked, setPicked] = useState<string | null>(null);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      getItemStats()
        .then((v) => active && setStats(v))
        .catch(() => undefined);
      getCampaignStars()
        .then((all) => active && setStars(Object.values(all).reduce((a, b) => a + b, 0)))
        .catch(() => undefined);
      getNumber(StorageKeys.TOTAL_XP)
        .then((v) => active && setXp(v))
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, []),
  );

  const known = (item: Item) => (stats[item.name]?.correct ?? 0) > 0;
  const items = ITEMS.filter((i) => i.category === tab);
  const selected = items.find((i) => i.name === picked) ?? items.find(known) ?? items[0];
  const open = known(selected);
  const medal = open ? medalFor(stats[selected.name]?.correct ?? 0) : null;
  const factOf = (item: Item) => itemFact(item) ?? BOOK_FACTS[item.name]?.[lang];
  const { level, xpIntoLevel, nextLevelXP, levelStartXP } = getLevelProgress(xp);

  // Gegenstand schwebt sanft über dem Schild; beim Wechsel springt er kurz auf
  const [float] = useState(() => new Animated.Value(0));
  const [pop] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [float, reduceMotion]);
  const choose = (item: Item) => {
    sfx("tap");
    tapHaptic();
    setPicked(item.name);
    if (reduceMotion) return;
    pop.setValue(0.8);
    Animated.spring(pop, { toValue: 1, speed: 18, bounciness: 12, useNativeDriver: true }).start();
  };
  const chooseTab = (category: Category) => {
    sfx("tap");
    tapHaptic();
    setTab(category);
    setPicked(null);
  };

  const binKey = CATEGORY_BIN[selected.category];
  const model = 118 * s;

  const header = !embedded && (
    <View style={[styles.header, { paddingTop: insets.top + 8 * s, paddingHorizontal: 16 * s, height: insets.top + 74 * s }]}>
      {/* Zurück: blauer Knopf */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("common.back")}
        hitSlop={8}
        onPress={() => {
          sfx("tap");
          tapHaptic();
          if (router.canGoBack()) router.back();
          else router.replace("/start");
        }}
        style={({ pressed }) => [styles.back, { width: 42 * s, height: 42 * s, borderRadius: 13 * s, borderBottomWidth: 4 * s }, pressed && styles.down]}
      >
        <MaterialCommunityIcons name="chevron-left" size={32 * s} color="#FFFFFF" />
      </Pressable>
      <Banner text={t("nav.regal").toUpperCase()} s={s} />
      <View style={[styles.row, { gap: 6 * s }]}>
        <View accessible accessibilityLabel={t("header.level.title", { n: level })} style={[styles.plate, { width: 44 * s, paddingBottom: 3 * s, borderRadius: 8 * s }]}>
          <View style={[styles.avatar, { width: 32 * s, height: 32 * s, borderRadius: 16 * s, marginTop: -6 * s, borderWidth: 2 * s }]}>
            <Image source={AVATAR} contentFit="cover" contentPosition="left" style={{ width: 32 * s * (193 / 70), height: 32 * s } as ImageStyle} />
          </View>
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.plateText, { fontSize: 8.5 * s }]}>
            {t("header.level.title", { n: level })}
          </Text>
          <View style={[styles.xp, { width: 34 * s, height: 4 * s, borderRadius: 2 * s }]}>
            <View style={{ width: `${Math.min(xpIntoLevel / Math.max(nextLevelXP - levelStartXP, 1), 1) * 100}%`, height: "100%", backgroundColor: "#56C23F" }} />
          </View>
        </View>
        <View accessible accessibilityLabel={`${t("common.stars")}: ${stars}`} style={[styles.plate, { width: 38 * s, height: 44 * s, borderRadius: 8 * s }]}>
          <Text allowFontScaling={false} style={{ fontSize: 20 * s, color: "#FFC12E" }}>
            ★
          </Text>
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.plateText, { fontSize: 11 * s }]}>
            {stars}
          </Text>
        </View>
      </View>
    </View>
  );

  /** Pergament-Schild mit dem gewählten Gegenstand. */
  const sign = (
    <View style={{ height: 300 * s, marginTop: embedded ? 16 * s : 6 * s }}>
      <View style={[styles.frame, { left: 26 * s, right: 26 * s, top: 0, bottom: 0, borderRadius: 10 * s, borderWidth: 7 * s, borderBottomWidth: 10 * s }]}>
        <View style={[styles.parchment, { borderRadius: 4 * s }]} />
      </View>
      {/* Seile an den Ecken und Seiten */}
      {(
        [
          [34, -6, true],
          [336, -6, true],
          [18, 60, false],
          [344, 60, false],
          [18, 226, false],
          [344, 226, false],
          [64, 286, true],
          [306, 286, true],
        ] as const
      ).map(([x, y, v]) => (
        <Rope key={`${x}-${y}`} s={s} left={x} top={y} vertical={v} />
      ))}

      {/* Spielmodell schwebt über der Oberkante (auch noch nicht entdeckt: dann blass) */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.model,
          {
            top: 14 * s,
            left: (W * s - model) / 2,
            width: model,
            height: model,
            opacity: open ? 1 : 0.45,
            transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -6 * s] }) }, { scale: pop }],
          },
        ]}
      >
        <Image source={BOOK_IMAGES[selected.name]} contentFit="contain" style={[StyleSheet.absoluteFill as ImageStyle, { margin: 18 * s }]} />
        <ItemPreview3D item={selected} size={model} background={PARCHMENT} calm={reduceMotion} label={open ? itemName(selected) : t("book.lockedItem")} />
      </Animated.View>
      {/* Funkeln */}
      {[
        [112, 30, 15],
        [252, 20, 11],
        [262, 104, 14],
        [104, 100, 9],
      ].map(([x, y, size]) => (
        <Text key={x} pointerEvents="none" allowFontScaling={false} style={[styles.sparkle, { left: x * s, top: y * s, fontSize: size * s, opacity: open ? 1 : 0.4 }]}>
          ✦
        </Text>
      ))}

      <View style={{ position: "absolute", left: 46 * s, right: 46 * s, top: 140 * s, alignItems: "center" }}>
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.name, { fontSize: 24 * s }]}>
          {open ? itemName(selected) : t("book.locked")}
        </Text>
        <View style={[styles.row, { alignItems: "center", gap: 6 * s, marginTop: 6 * s, paddingHorizontal: 4 * s }]}>
          <MaterialCommunityIcons name="recycle" size={17 * s} color="#3BA53A" />
          <Text allowFontScaling={false} numberOfLines={3} adjustsFontSizeToFit style={[styles.fact, { fontSize: 13.5 * s, flexShrink: 1 }]}>
            {open ? factOf(selected) : t("book.lockedHint")}
          </Text>
        </View>
        {/* Gefunden (grün) oder noch nicht (grau mit Schloss) – dazu die Tonne */}
        <View style={[styles.row, { gap: 8 * s, marginTop: 12 * s }]}>
          <View style={[styles.pill, open ? styles.pillFound : styles.pillLocked, { height: 30 * s, borderRadius: 9 * s, paddingHorizontal: 11 * s, gap: 5 * s, borderWidth: 1.5 * s }]}>
            <MaterialCommunityIcons name={open ? "check-circle" : "lock"} size={16 * s} color={open ? "#3BA53A" : "#8C8F99"} />
            <Text allowFontScaling={false} style={[styles.pillText, { fontSize: 13.5 * s, color: open ? "#2F7F2E" : "#6E717B" }]}>
              {open ? t("book.found") : t("book.notFound")}
            </Text>
            {medal && (
              <Text allowFontScaling={false} style={{ fontSize: 13 * s }}>
                {MEDAL_ICON[medal]}
              </Text>
            )}
          </View>
          <View style={[styles.pill, { height: 30 * s, borderRadius: 9 * s, paddingHorizontal: 11 * s, backgroundColor: BinColors[binKey].fill }]}>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.pillText, { fontSize: 13 * s, color: BinColors[binKey].on }]}>
              {t(`bin.${binKey}` as TranslationKey)}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  /** Holzregal: Reiter je Tonne, darunter das Fach mit den Gegenständen. */
  const tile = 66 * s;
  const gap = 10 * s;
  const shelf = (
    <View style={{ marginTop: 22 * s, paddingHorizontal: 22 * s, flex: 1, minHeight: 300 * s }}>
      <View style={[styles.row, { gap: 5 * s, paddingHorizontal: 14 * s, zIndex: 1, alignItems: "flex-end" }]}>
        {CATEGORY_ORDER.map((category) => {
          const on = category === tab;
          const key = CATEGORY_BIN[category];
          const all = ITEMS.filter((i) => i.category === category);
          const got = all.filter(known).length;
          return (
            <Pressable
              key={category}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${t(`bin.${key}` as TranslationKey)}, ${got} / ${all.length}`}
              onPress={() => chooseTab(category)}
              style={({ pressed }) => [
                styles.tab,
                on && styles.tabOn,
                { flex: 1, height: (on ? 36 : 31) * s, borderTopLeftRadius: 10 * s, borderTopRightRadius: 10 * s, borderWidth: 2 * s },
                pressed && styles.down,
              ]}
            >
              <MaterialCommunityIcons name={TAB_ICON[category]} size={(on ? 21 : 17) * s} color={on ? BinColors[key].fill : "#4B2E16"} />
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.cabinet, { flex: 1, borderRadius: 8 * s, borderWidth: 6 * s, borderTopWidth: 11 * s, borderBottomWidth: 12 * s }]}>
        <ScrollView contentContainerStyle={[styles.grid, { padding: 12 * s, gap }]} showsVerticalScrollIndicator={false}>
          {items.map((item) => {
            const isOpen = known(item);
            const on = item.name === selected.name;
            return (
              <Pressable
                key={item.name}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={isOpen ? itemName(item) : t("book.lockedItem")}
                onPress={() => choose(item)}
                style={({ pressed }) => [
                  isOpen ? styles.slot : styles.slotLocked,
                  { width: tile, height: tile * 0.94, borderRadius: 9 * s, borderBottomWidth: 4 * s },
                  on && { borderWidth: 2.5 * s, borderColor: "#FFC12E" },
                  pressed && styles.down,
                ]}
              >
                {/* Spielmodell – entdeckt farbig, sonst blass mit Schloss in der Ecke */}
                <Image source={ITEM_IMAGES[item.name]} contentFit="cover" style={[StyleSheet.absoluteFill as ImageStyle, !isOpen && styles.faded]} />
                {!isOpen && (
                  <View style={[styles.lockBadge, { width: 22 * s, height: 22 * s, borderRadius: 11 * s, top: 3 * s, right: 3 * s }]}>
                    <MaterialCommunityIcons name="lock" size={14 * s} color="#F2B530" />
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <View style={{ height: embedded ? 8 * s : insets.bottom + 10 * s }} />
    </View>
  );

  if (embedded)
    return (
      <View style={{ height: 720 * s }}>
        {sign}
        {shelf}
      </View>
    );
  return (
    <View style={styles.root}>
      <Image source={BACKGROUND} contentFit="cover" style={StyleSheet.absoluteFill as ImageStyle} />
      {header}
      {sign}
      {shelf}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#8CCB5E" },
  row: { flexDirection: "row" },
  down: { transform: [{ scale: 0.93 }] },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  back: { backgroundColor: BLUE, borderColor: BLUE_DARK, alignItems: "center", justifyContent: "center" },
  banner: { backgroundColor: WOOD_LIGHT, borderColor: WOOD_DARK, alignItems: "center", justifyContent: "center", zIndex: 1 },
  bannerText: { fontFamily: TITLE, color: "#FFF6E6", textShadowColor: WOOD_DARK, textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 0 },
  tail: { backgroundColor: WOOD, borderWidth: 1, borderColor: WOOD_DARK },
  nail: { position: "absolute", backgroundColor: "#7C7F86" },
  plate: { backgroundColor: "#FFF6E0", alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: "#E2CE9F" },
  plateText: { fontFamily: TITLE, color: INK },
  avatar: { overflow: "hidden", borderColor: "#FFFFFF", backgroundColor: "#BFE3F7" },
  xp: { backgroundColor: "#D4D7DE", overflow: "hidden", marginTop: 1 },
  frame: { position: "absolute", backgroundColor: PARCHMENT, borderColor: WOOD, borderBottomColor: WOOD_DARK },
  parchment: { flex: 1, backgroundColor: PARCHMENT, borderWidth: 1, borderColor: "#E6D2A8" },
  rope: { position: "absolute", backgroundColor: ROPE, borderWidth: 1.5, borderColor: "#A88B57" },
  model: { position: "absolute", overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: PARCHMENT },
  sparkle: { position: "absolute", color: "#FFC93C", textShadowColor: "rgba(120,90,40,0.35)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 3 },
  name: { fontFamily: TITLE, color: INK, textAlign: "center" },
  fact: { fontFamily: BODY, color: INK, textAlign: "center" },
  pill: { flexDirection: "row", alignItems: "center", justifyContent: "center" },
  pillFound: { backgroundColor: "#E4F2D6", borderColor: "#A8D58C" },
  pillLocked: { backgroundColor: "#ECE7DD", borderColor: "#C9C3B6" },
  pillText: { fontFamily: TITLE },
  tab: { backgroundColor: WOOD, borderColor: WOOD_DARK, borderBottomWidth: 0, alignItems: "center", justifyContent: "center" },
  tabOn: { backgroundColor: "#F3DDB4" },
  cabinet: { backgroundColor: "#7A4A26", borderColor: WOOD, borderTopColor: WOOD_LIGHT, borderBottomColor: WOOD_DARK, overflow: "hidden", marginTop: -2 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center" },
  slot: { backgroundColor: ITEM_IMAGE_BG, borderColor: "#D8BE8C", overflow: "hidden" },
  slotLocked: { backgroundColor: "#5E3A1D", borderColor: "#4A2D16", overflow: "hidden" },
  faded: { opacity: 0.5 },
  lockBadge: { position: "absolute", backgroundColor: "rgba(60,36,16,0.75)", alignItems: "center", justifyContent: "center" },
});
