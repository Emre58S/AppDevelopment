// Datei: components/start/trick-arena.tsx — Reiter „Trickwurf“: die freie Wurf-Arena im Hinterhof
//
// Kein zweiter Startschirm (Nutzer, 13.12.): kein großes Logo, freier Blick auf die drei Hof-Tonnen. Jeder Wurf ist
// ein anderer Gegenstand; richtig eingeworfen zählt die Serie hoch, daneben oder falsche Tonne beginnt sie neu
// (mit freundlichem Hinweis, wohin er gehört). Oben eine kleine Serie-/Rekord-Anzeige, unten die kompakte
// Tagesmission und der Weg zu den Trick-Orten. Der Hof wird mit jeder geschafften Welt sauberer (wie vorher).
//
// Belohnung (Nutzer, 14.12.): jeder richtige Wurf gibt ein wenig XP (die Kopfleiste zählt sofort mit) und zählt
// für die Tagesmissionen und den Lernstand im Regal wie in den Runden; bei Serie 5, 10, 20 … gibt es Extra-XP.
// Treffer klingen nach ihrem Material (Glas klirrt, Dose scheppert).

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, type ImageStyle, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useShell } from "@/components/nav/shell-context";
import { addLiveXp } from "@/components/nav/wood-top-bar";
import { StartYard } from "@/components/start/start-yard";
import { tapHaptic } from "@/components/ui/press";
import { type Item } from "@/constants/items";
import { BACKYARD_BINS, getBinByCategory } from "@/game/bins";
import { cleanWorlds } from "@/game/campaign";
import { itemMaterial } from "@/game/item-mass";
import { addMissionCounts, type Mission, MISSION_XP, type MissionDay, missionProgress } from "@/game/missions";
import { useAppSettings, useI18n } from "@/providers/app-settings";
import { sfx, sfxMaterial } from "@/utils/sfx";
import { getCampaignStars, getMissionDay, getNumber, queueThrowRecord, setNumber, StorageKeys } from "@/utils/storage";

const WOOD_BUTTON = require("@/assets/online/entwurf/knopf-holz.png");
const PARCHMENT = require("@/assets/regal/pergament-breit.png");
const INK = "#4A2B14";
const WOOD_INK = "#5A3517";
/** Geschaffte Welten, ab denen der Hof ganz sauber ist. */
const CLEAN_WORLDS = 6;
/** XP je richtigem Wurf – bewusst klein (freies Üben ohne Ende), dazu Extra bei Serien-Marken. */
const ARENA_XP = 2;
const MILESTONES = [5, 10, 20, 30, 50, 75, 100];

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
  /** Kurze Meldung über dem Hof: wohin ein Fehlwurf gehört, Serien-Marke, Tagesmission geschafft. */
  const [note, setNote] = useState<{ text: string; good: boolean } | null>(null);
  /** „+N XP“, das vom Serien-Schild aufsteigt. */
  const [gain, setGain] = useState(0);
  const [rise] = useState(() => new Animated.Value(0));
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
  const hideNote = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(hideNote.current), []);
  const showNote = (text: string, good: boolean) => {
    clearTimeout(hideNote.current);
    setNote({ text, good });
    hideNote.current = setTimeout(() => setNote(null), 2600);
  };
  const showGain = (xp: number) => {
    setGain(xp);
    rise.setValue(0);
    Animated.timing(rise, { toValue: 1, duration: 900, useNativeDriver: true }).start();
  };

  const onHit = (index: number, _at: { x: number; y: number }, item: Item) => {
    const bin = getBinByCategory(item.category);
    if (BACKYARD_BINS[index]?.category === item.category) {
      sfxMaterial(itemMaterial(item));
      const next = combo + 1;
      setCombo(next);
      bump();
      if (next > best) {
        setBest(next);
        setNumber(StorageKeys.ARENA_BEST, next).catch(() => undefined);
      }
      // XP: klein je Wurf, Extra bei Serien-Marken; Tagesmission wie in den Runden
      const bonus = MILESTONES.includes(next) ? next : 0;
      let xp = ARENA_XP + bonus;
      queueThrowRecord({ correct: true, xp, item: item.name, bin: bin?.key, streak: next });
      if (day) {
        const m = addMissionCounts(day, { bins: bin ? { [bin.key]: 1 } : {}, correct: 1, maxStreak: next, stations: 0, online: 0 });
        setDay(m.day);
        if (m.newlyDone.length > 0) {
          xp += m.newlyDone.length * MISSION_XP;
          sfx("levelup");
          showNote(t("mission.doneBanner", { xp: m.newlyDone.length * MISSION_XP }), true);
        } else if (bonus) showNote(t("arena.milestone", { n: next, xp: bonus }), true);
      } else if (bonus) showNote(t("arena.milestone", { n: next, xp: bonus }), true);
      addLiveXp(xp);
      showGain(xp);
      return;
    }
    // Falsche Tonne: nie strafend – nur zeigen, wohin es gehört (zählt für den Lernstand im Regal)
    sfx("wrong");
    setCombo(0);
    queueThrowRecord({ correct: false, xp: 0, item: item.name, bin: bin?.key });
    showNote(t("arena.wrong", { item: itemName(item), bin: bin ? t(bin.labelKey) : item.category }), false);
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
          {gain > 0 && (
            <Animated.Text
              allowFontScaling={false}
              style={[
                styles.gain,
                { opacity: rise.interpolate({ inputRange: [0, 0.2, 0.75, 1], outputRange: [0, 1, 1, 0] }) },
                { transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [6, -26] }) }] },
              ]}
            >
              +{gain} XP
            </Animated.Text>
          )}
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
      {(note || best === 0) && (
        <View pointerEvents="none" style={[styles.hint, note?.good && styles.hintGood, { top: top + 56 }]}>
          <Text allowFontScaling={false} style={styles.hintText}>
            {note ? note.text : t("arena.hint")}
          </Text>
        </View>
      )}

      {/* Unten, klein und dezent: Trick-Orte und die kompakte Tagesmission */}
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
          <Image source={WOOD_BUTTON} contentFit="fill" style={StyleSheet.absoluteFill as ImageStyle} />
          <MaterialCommunityIcons name="map-marker-star" size={15} color={INK} />
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={styles.placesText}>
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
          <MaterialCommunityIcons name="gift" size={16} color="#D9472F" />
          <View style={styles.missionBody}>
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
  hintGood: { backgroundColor: "rgba(226,245,206,0.95)", borderColor: "#4E9A2F" },
  hintText: { fontFamily: "Fredoka_700Bold", fontSize: 15, color: WOOD_INK, textAlign: "center" },
  gain: {
    position: "absolute",
    alignSelf: "center",
    top: 44,
    fontFamily: "Fredoka_700Bold",
    fontSize: 15,
    color: "#FFE07A",
    textShadowColor: "#6B3E1C",
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 0,
  },
  bottomRow: { position: "absolute", left: 10, right: 10, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  // Klein und dezent (Nutzer, 14.12.): kleines Holzschild statt großem blauem Knopf
  places: { height: 34, flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 11, paddingBottom: 2, opacity: 0.92 },
  placesText: { fontFamily: "Fredoka_700Bold", fontSize: 12, color: INK },
  // Mitte frei lassen: dort liegt der nächste Gegenstand
  mission: { width: 140, height: 46, flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 10, paddingRight: 11, opacity: 0.92 },
  missionBody: { flex: 1, justifyContent: "center" },
  missionText: { fontFamily: "Fredoka_700Bold", fontSize: 10.5, color: WOOD_INK },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: "#E3C99A", borderWidth: 1, borderColor: "#B98A55", overflow: "hidden" },
  fill: { height: "100%", backgroundColor: "#56C23F" },
  // klarer Zähler (Nutzer, 14.12.)
  count: { fontFamily: "Fredoka_700Bold", fontSize: 12, color: WOOD_INK },
  down: { transform: [{ scale: 0.94 }] },
});
