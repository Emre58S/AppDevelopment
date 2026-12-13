// Datei: components/start/trick-arena.tsx — Reiter „Trickwurf“: die freie Wurf-Arena im Hinterhof
//
// Kein zweiter Startschirm (Nutzer, 13.12.): kein großes Logo, freier Blick auf die drei Hof-Tonnen. Jeder Wurf ist
// ein anderer Gegenstand; richtig eingeworfen zählt die Serie hoch, daneben oder falsche Tonne beginnt sie neu
// (mit freundlichem Hinweis, wohin er gehört). Oben eine kleine Serie-/Rekord-Anzeige, unten die kompakte
// Tagesmission und der Weg zu den Trick-Orten. Der Hof wird mit jeder geschafften Welt sauberer (wie vorher).

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, type ImageStyle, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useShell } from "@/components/nav/shell-context";
import { StartYard } from "@/components/start/start-yard";
import { tapHaptic } from "@/components/ui/press";
import { type Item } from "@/constants/items";
import { BACKYARD_BINS, getBinByCategory } from "@/game/bins";
import { cleanWorlds } from "@/game/campaign";
import { type Mission, type MissionDay, missionProgress } from "@/game/missions";
import { useAppSettings, useI18n } from "@/providers/app-settings";
import { sfx } from "@/utils/sfx";
import { getCampaignStars, getMissionDay, getNumber, setNumber, StorageKeys } from "@/utils/storage";

const WOOD_BUTTON = require("@/assets/online/entwurf/knopf-holz.png");
const BLUE_BUTTON = require("@/assets/online/entwurf/knopf.png");
const PARCHMENT = require("@/assets/regal/pergament-breit.png");
const INK = "#4A2B14";
const WOOD_INK = "#5A3517";
/** Geschaffte Welten, ab denen der Hof ganz sauber ist. */
const CLEAN_WORLDS = 6;

export function TrickArena() {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const shell = useShell();
  const { t, itemName } = useI18n();
  const { reduceMotion } = useAppSettings();

  const [clean, setClean] = useState<number | null>(null);
  const [day, setDay] = useState<MissionDay | null>(null);
  const [best, setBest] = useState(0);
  const [combo, setCombo] = useState(0);
  /** Hinweis nach einem Fehlwurf: was es war und wohin es gehört. */
  const [wrong, setWrong] = useState<{ item: Item; bin: string } | null>(null);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      getCampaignStars()
        .then((all) => active && setClean(cleanWorlds(all)))
        .catch(() => active && setClean(0));
      getMissionDay()
        .then((d) => active && setDay(d))
        .catch(() => undefined);
      getNumber(StorageKeys.ARENA_BEST)
        .then((v) => active && setBest(v))
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, []),
  );

  // Serie springt bei jedem Treffer kurz auf
  const [pop] = useState(() => new Animated.Value(1));
  const bump = () => {
    if (reduceMotion) return;
    pop.setValue(1.35);
    Animated.spring(pop, { toValue: 1, speed: 20, bounciness: 14, useNativeDriver: true }).start();
  };
  const hideWrong = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(hideWrong.current), []);

  const onHit = (index: number, _at: { x: number; y: number }, item: Item) => {
    clearTimeout(hideWrong.current);
    if (BACKYARD_BINS[index]?.category === item.category) {
      setWrong(null);
      const next = combo + 1;
      setCombo(next);
      bump();
      if (next > best) {
        setBest(next);
        setNumber(StorageKeys.ARENA_BEST, next).catch(() => undefined);
      }
      return;
    }
    // Falsche Tonne: nie strafend – nur zeigen, wohin es gehört
    sfx("wrong");
    setCombo(0);
    const right = getBinByCategory(item.category);
    setWrong({ item, bin: right ? t(right.labelKey) : item.category });
    hideWrong.current = setTimeout(() => setWrong(null), 2600);
  };
  const onMiss = () => setCombo(0);

  const missionText = (m: Mission) => {
    if (m.kind === "bin" && m.bin) return t("mission.bin", { bin: t(`bin.${m.bin}`), n: m.goal });
    if (m.kind === "streak") return t("mission.streak", { n: m.goal });
    if (m.kind === "correct") return t("mission.correct", { n: m.goal });
    if (m.kind === "online") return t("mission.online");
    return t("mission.station");
  };
  const mission = day?.missions.find((m) => !day.done.includes(m.id));
  const done = mission && day ? missionProgress(mission, day.counts) : 0;

  const top = insets.top + shell.topBar + 6;
  const bottom = shell.bottomInset + 10;
  return (
    <View style={styles.root}>
      {clean !== null && (
        <StartYard
          key={clean}
          width={window.width}
          height={window.height}
          dirt={1 - Math.min(clean, CLEAN_WORLDS) / CLEAN_WORLDS}
          enabled
          arena
          onHit={onHit}
          onMiss={onMiss}
        />
      )}

      {/* Serie und Rekord: klein, oben in der Mitte */}
      <View pointerEvents="none" style={[styles.scoreRow, { top }]}>
        <View style={styles.score}>
          <Image source={WOOD_BUTTON} contentFit="fill" style={StyleSheet.absoluteFill as ImageStyle} />
          <Animated.View style={[styles.scoreInside, { transform: [{ scale: pop }] }]}>
            <MaterialCommunityIcons name="lightning-bolt" size={20} color={combo > 0 ? "#FFB000" : "#9C8A6A"} style={styles.iconShadow} />
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={styles.scoreText}>
              {t("arena.combo", { n: combo })}
            </Text>
          </Animated.View>
        </View>
        <View style={styles.score}>
          <Image source={WOOD_BUTTON} contentFit="fill" style={StyleSheet.absoluteFill as ImageStyle} />
          <View style={styles.scoreInside}>
            <MaterialCommunityIcons name="trophy" size={18} color="#E0A11B" style={styles.iconShadow} />
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={styles.scoreText}>
              {t("arena.best", { n: best })}
            </Text>
          </View>
        </View>
      </View>

      {/* Hinweis: am Anfang die Aufgabe, nach einem Fehlwurf, wohin es gehört */}
      {(wrong || best === 0) && (
        <View pointerEvents="none" style={[styles.hint, { top: top + 56 }]}>
          <Text allowFontScaling={false} style={styles.hintText}>
            {wrong ? t("arena.wrong", { item: itemName(wrong.item), bin: wrong.bin }) : t("arena.hint")}
          </Text>
        </View>
      )}

      {/* Unten: Trick-Orte (blauer Knopf) und die kompakte Tagesmission */}
      <View pointerEvents="box-none" style={[styles.bottomRow, { bottom }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("arena.places")}
          onPress={() => {
            sfx("tap");
            tapHaptic();
            router.push("/trickmodus");
          }}
          style={({ pressed }) => [styles.places, pressed && styles.down]}
        >
          <Image source={BLUE_BUTTON} contentFit="fill" style={StyleSheet.absoluteFill as ImageStyle} />
          <MaterialCommunityIcons name="map-marker-star" size={20} color="#FFFFFF" />
          <Text allowFontScaling={false} numberOfLines={2} adjustsFontSizeToFit style={styles.placesText}>
            {t("arena.places")}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t("mission.one")}: ${mission ? missionText(mission) : t("mission.allDone")}`}
          onPress={() => {
            sfx("tap");
            tapHaptic();
            router.push("/missionen");
          }}
          style={({ pressed }) => [styles.mission, pressed && styles.down]}
        >
          <Image source={PARCHMENT} contentFit="fill" style={StyleSheet.absoluteFill as ImageStyle} />
          <MaterialCommunityIcons name="gift" size={22} color="#D9472F" />
          <View style={styles.missionBody}>
            <Text allowFontScaling={false} numberOfLines={1} style={styles.missionTitle}>
              {t("mission.one")}
            </Text>
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={styles.missionText}>
              {mission ? missionText(mission) : t("mission.allDone")}
            </Text>
            <View style={styles.progressRow}>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${mission ? Math.max((done / mission.goal) * 100, 5) : 100}%` }]} />
              </View>
              {mission && (
                <Text allowFontScaling={false} style={styles.count}>
                  {done} / {mission.goal}
                </Text>
              )}
            </View>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#7FB347" },
  scoreRow: { position: "absolute", left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 8 },
  score: { width: 118, height: 44 },
  scoreInside: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 10, paddingBottom: 3 },
  scoreText: { flexShrink: 1, fontFamily: "Fredoka_700Bold", fontSize: 16, color: INK },
  iconShadow: { textShadowColor: "rgba(74,43,20,0.55)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1 },
  hint: {
    position: "absolute",
    alignSelf: "center",
    maxWidth: "86%",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: "rgba(251,231,198,0.94)",
    borderWidth: 2,
    borderColor: "#A0683A",
  },
  hintText: { fontFamily: "Fredoka_700Bold", fontSize: 15, color: WOOD_INK, textAlign: "center" },
  bottomRow: { position: "absolute", left: 10, right: 10, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  places: { width: 100, height: 56, alignItems: "center", justifyContent: "center", paddingHorizontal: 10, paddingBottom: 3 },
  placesText: {
    fontFamily: "Fredoka_700Bold",
    fontSize: 13,
    color: "#FFFFFF",
    textAlign: "center",
    textShadowColor: "#1D4470",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 0,
  },
  // Mitte frei lassen: dort liegt der nächste Gegenstand
  mission: { width: 156, height: 70, flexDirection: "row", alignItems: "center", gap: 5, paddingLeft: 13, paddingRight: 15 },
  missionBody: { flex: 1, justifyContent: "center" },
  missionTitle: { fontFamily: "Fredoka_700Bold", fontSize: 12.5, color: WOOD_INK },
  missionText: { fontFamily: "Fredoka_600SemiBold", fontSize: 11, color: WOOD_INK },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 3 },
  track: { flex: 1, height: 9, borderRadius: 5, backgroundColor: "#E3C99A", borderWidth: 1, borderColor: "#B98A55", overflow: "hidden" },
  fill: { height: "100%", backgroundColor: "#56C23F" },
  count: { fontFamily: "Fredoka_600SemiBold", fontSize: 11, color: WOOD_INK },
  down: { transform: [{ scale: 0.94 }] },
});
