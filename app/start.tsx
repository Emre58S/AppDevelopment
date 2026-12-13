// Datei: app/start.tsx — Startschirm nach Entwurf (Nutzer, 13.12.), Low-Poly-Stil wie der Pfad
//
// Der Hinterhof aus den Leveln (components/start/start-yard.tsx): drei echte Tonnen an denselben Plätzen
// wie im Pfad – grün = Pfad, blau = Online, gelb = Regal. Antippen oder das Papier hineinwerfen (Wurf wie
// in den Leveln) öffnet den Bereich. Am Anfang ist der Hof grau und vermüllt, mit jeder geschafften Welt
// wird er sauberer. Kopf (Spieler, Sterne, Zahnrad) und Tagesmission sind Bilder aus
// dem Entwurf (tools/start-sprites.mjs). Knöpfe im Holz-Look wie Pfad, Online und Regal (Nutzer, 13.12.):
// Holzschilder vorn auf den Tonnen (statt der Etiketten), Kopf aus Holzbrettern (Level mit XP, Sterne, Flamme,
// Zahnrad – ohne Avatar), „Werfen“ als blauer Spielknopf. Alle Maße unten sind Punkte
// im Entwurf (357 × 773).

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { type Href, router, useFocusEffect } from "expo-router";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, type ImageStyle, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { StartYard, YARD_AREAS, type YardArea, yardLayout } from "@/components/start/start-yard";

import { tapHaptic } from "@/components/ui/press";
import { cleanWorlds } from "@/game/campaign";
import { type Mission, type MissionDay, missionProgress } from "@/game/missions";
import { useAppSettings, useI18n } from "@/providers/app-settings";
import { fetchOpenChallenges, leaderboardReady } from "@/utils/leaderboard";
import { playMusic, refreshMusicSetting } from "@/utils/music";
import { refreshSfxSetting, sfx } from "@/utils/sfx";
import { getCampaignStars, getFlame, getLevelProgress, getMissionDay, getNumber, StorageKeys } from "@/utils/storage";
import { type FlameStatus } from "@/utils/streak";

const TITLE = require("../assets/start/titel.png");
/** Knöpfe aus dem Online-Entwurf: Holz (288 × 136) und Blau (348 × 188). */
const WOOD_BUTTON = require("../assets/online/entwurf/knopf-holz.png");
const BLUE_BUTTON = require("../assets/online/entwurf/knopf.png");
const WIDTH = 357;
const HEIGHT = 773;

const CREAM = "#FFF8E6";
/** Schrift auf Holz (wie Online). */
const INK = "#4A2B14";
/** Dunkle Tinte auf dem Pergament (wie im Regal). */
const WOOD_INK = "#5A3517";

type Box = [x: number, y: number, width: number, height: number];

/** Ausgeschnittene Teile des Entwurfs mit ihrer Lage (wie in tools/start-sprites.mjs). */
const PARTS = {
  spieler: { image: WOOD_BUTTON, box: [8, 50, 146, 58] as Box },
  sterne: { image: WOOD_BUTTON, box: [158, 52, 72, 54] as Box },
  flamme: { image: WOOD_BUTTON, box: [234, 52, 64, 54] as Box },
  zahnrad: { image: WOOD_BUTTON, box: [302, 52, 48, 54] as Box },
  mission: { image: require("../assets/regal/pergament-breit.png"), box: [124, 670, 223, 89] as Box },
};

/** Schild und Ziel je Bereich (Reihenfolge der Tonnen: YARD_AREAS). */
const AREAS: Record<YardArea, { edge: string; icon: keyof typeof MaterialCommunityIcons.glyphMap; color: string; href: Href }> = {
  pfad: { edge: "#3E9B35", icon: "map-legend", color: "#56C23F", href: "/bereiche?start=pfad" },
  online: { edge: "#2F6FC0", icon: "earth", color: "#3D82D9", href: "/bereiche?start=online" },
  regal: { edge: "#E0A11B", icon: "book-open-page-variant", color: "#FFC12E", href: "/buch" },
};
/** Geschaffte Welten, ab denen der Hof ganz sauber ist. */
const CLEAN_WORLDS = 6;

/** Ein Teil des Entwurfs als Knopf: fliegt ein, leuchtet auf, federt beim Drücken. */
function Part({
  part,
  s,
  label,
  onPress,
  delay,
  from,
  children,
}: {
  part: keyof typeof PARTS;
  s: number;
  label: string;
  onPress: () => void;
  delay: number;
  from: "top" | "left";
  children?: ReactNode;
}) {
  const { reduceMotion } = useAppSettings();
  const [enter] = useState(() => new Animated.Value(0));
  const [down] = useState(() => new Animated.Value(1));
  const [lift] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduceMotion) {
      enter.setValue(1);
      return;
    }
    Animated.spring(enter, { toValue: 1, delay, speed: 11, bounciness: 9, useNativeDriver: true }).start();
  }, [enter, delay, reduceMotion]);

  const { image, box } = PARTS[part];
  const [x, y, width, height] = box;
  const offset = enter.interpolate({ inputRange: [0, 1], outputRange: [from === "top" ? -140 * s : -WIDTH * s, 0] });
  const spring = (toValue: number) =>
    Animated.spring(down, { toValue, speed: 40, bounciness: toValue === 1 ? 14 : 0, useNativeDriver: true }).start();
  const highlight = (toValue: number) => Animated.timing(lift, { toValue, duration: toValue ? 110 : 220, useNativeDriver: true }).start();
  const grow = lift.interpolate({ inputRange: [0, 1], outputRange: [1, reduceMotion ? 1 : 1.045] });
  return (
    <Animated.View
      style={{
        position: "absolute",
        left: x * s,
        top: y * s,
        width: width * s,
        height: height * s,
        transform: [from === "top" ? { translateY: offset } : { translateX: offset }, { scale: Animated.multiply(down, grow) }],
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onHoverIn={() => highlight(1)}
        onHoverOut={() => highlight(0)}
        onPressIn={() => {
          highlight(1);
          spring(0.93);
        }}
        onPressOut={() => {
          highlight(0);
          spring(1);
        }}
        onPress={() => {
          sfx("tap");
          tapHaptic();
          onPress();
        }}
        style={StyleSheet.absoluteFill}
      >
        <Image source={image} contentFit="fill" style={StyleSheet.absoluteFill as ImageStyle} />
        {children}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: Animated.multiply(lift, 0.18) }]}>
          <Image source={image} tintColor="#FFFFFF" contentFit="fill" style={StyleSheet.absoluteFill as ImageStyle} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/** Schild unter einer Tonne (die Tonne selbst steht in der 3D-Szene); Antippen öffnet den Bereich. */
function BinSign({
  area,
  rect,
  s,
  label,
  dot,
  delay,
  onPress,
}: {
  area: YardArea;
  rect: { x: number; y: number; w: number; h: number };
  s: number;
  label: string;
  dot?: boolean;
  delay: number;
  onPress: () => void;
}) {
  const { reduceMotion } = useAppSettings();
  const [enter] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduceMotion) {
      enter.setValue(1);
      return;
    }
    Animated.spring(enter, { toValue: 1, delay, speed: 10, bounciness: 10, useNativeDriver: true }).start();
  }, [enter, delay, reduceMotion]);
  const a = AREAS[area];
  // vorn auf der Tonne, wo sonst das Etikett klebt
  const w = Math.min(rect.w * 1.04, 94 * s);
  const h = w * 0.44;
  const cx = rect.x + rect.w / 2;
  const top = rect.y + rect.h * 0.7 - h / 2;
  const rise = enter.interpolate({ inputRange: [0, 1], outputRange: [30 * s, 0] });
  return (
    <>
      {/* Symbol des Bereichs groß auf der Front (statt Recycling-Zeichen) */}
      <Animated.View
        pointerEvents="none"
        style={[styles.binIcon, { left: rect.x, width: rect.w, top: rect.y + rect.h * 0.25, height: rect.h * 0.3, opacity: enter }]}
      >
        <MaterialCommunityIcons name={a.icon} size={rect.w * 0.42} color="#FFFFFF" style={styles.binIconShadow} />
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={{ position: "absolute", left: cx - w / 2, top, width: w, height: h, opacity: enter, transform: [{ translateY: rise }] }}
      >
        <Image source={WOOD_BUTTON} contentFit="fill" style={StyleSheet.absoluteFill as ImageStyle} />
        <View style={[StyleSheet.absoluteFill, styles.sign, { gap: 3 * s, paddingHorizontal: 9 * s, paddingBottom: 3 * s }]}>
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.signText, { fontSize: Math.min(17 * s, w * 0.2) }]}>
            {label}
          </Text>
        </View>
        {dot ? <View style={[styles.dot, { width: 11 * s, height: 11 * s, borderRadius: 6 * s, top: -3 * s, right: -1 * s }]} /> : null}
      </Animated.View>
      {/* Tippfläche: Tonne und Schild zusammen */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          sfx("tap");
          tapHaptic();
          onPress();
        }}
        style={{ position: "absolute", left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
      />
    </>
  );
}

export default function StartScreen() {
  const window = useWindowDimensions();
  const yard = useMemo(() => yardLayout(window.width, window.height), [window.width, window.height]);
  const { t, lang } = useI18n();
  const { reduceMotion } = useAppSettings();
  // Auf iPhones füllt der Entwurf den Schirm; breite Fenster zeigen ihn mittig (der Garten füllt trotzdem alles)
  const s = Math.min(window.width / WIDTH, window.height / HEIGHT);
  const on = (part: keyof typeof PARTS, [x, y, width, height]: Box) => ({
    position: "absolute" as const,
    left: (x - PARTS[part].box[0]) * s,
    top: (y - PARTS[part].box[1]) * s,
    width: width * s,
    height: height * s,
  });

  // Farbwelle: wächst vom angetippten Ziel über den Schirm, dann blendet der Bereich ein (Bildschirm-Punkte)
  const [wave] = useState(() => new Animated.Value(0));
  const [waveFrom, setWaveFrom] = useState<{ x: number; y: number; color: string } | null>(null);
  const leaving = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(resetTimer.current);
    },
    [],
  );
  const open = (from: { x: number; y: number }, color: string, href: Href) => {
    if (leaving.current) return;
    if (reduceMotion) {
      router.push(href);
      return;
    }
    leaving.current = true;
    wave.setValue(0);
    setWaveFrom({ ...from, color });
    Animated.timing(wave, { toValue: 1, duration: 340, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => {
      router.push(href);
      timer.current = setTimeout(() => {
        setWaveFrom(null);
        leaving.current = false;
      }, 450);
    });
  };
  const openBin = (index: number) => {
    const a = AREAS[YARD_AREAS[index]];
    const top = yard.binTops[index];
    open({ x: top.x, y: top.y }, a.color, a.href);
  };
  /** Entwurfs-Punkt → Bildschirm (der Entwurf liegt mittig). */
  const screenOf = (x: number, y: number) => ({ x: (window.width - WIDTH * s) / 2 + x * s, y: (window.height - HEIGHT * s) / 2 + y * s });

  const [xp, setXp] = useState(0);
  const [stars, setStars] = useState(0);
  /** Geschaffte Welten → wie sauber der Garten ist (null: noch nicht geladen). */
  const [clean, setClean] = useState<number | null>(null);
  const [day, setDay] = useState<MissionDay | null>(null);
  const [flame, setFlame] = useState<{ count: number; status: FlameStatus }>({ count: 0, status: "none" });
  /** Offene Duelle → roter Punkt am Online-Schild. */
  const [duels, setDuels] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      refreshSfxSetting();
      refreshMusicSetting().then(() => playMusic("menu"));
      getNumber(StorageKeys.TOTAL_XP)
        .then((v) => active && setXp(v))
        .catch(() => undefined);
      getCampaignStars()
        .then((all) => {
          if (!active) return;
          setStars(Object.values(all).reduce((a, b) => a + b, 0));
          setClean(cleanWorlds(all));
        })
        .catch(() => active && setClean(0));
      getMissionDay()
        .then((d) => active && setDay(d))
        .catch(() => undefined);
      getFlame()
        .then((f) => active && setFlame(f))
        .catch(() => undefined);
      if (leaderboardReady)
        fetchOpenChallenges()
          .then((list) => active && setDuels(list.length))
          .catch(() => undefined);
      return () => {
        active = false;
      };
    }, []),
  );

  const { level, xpIntoLevel, nextLevelXP, levelStartXP } = getLevelProgress(xp);
  const number = (n: number) => n.toLocaleString(lang === "de" ? "de-DE" : "en-US");
  const missionText = (m: Mission) => {
    if (m.kind === "bin" && m.bin) return t("mission.bin", { bin: t(`bin.${m.bin}`), n: m.goal });
    if (m.kind === "streak") return t("mission.streak", { n: m.goal });
    if (m.kind === "correct") return t("mission.correct", { n: m.goal });
    if (m.kind === "online") return t("mission.online");
    return t("mission.station");
  };
  const mission = day?.missions.find((m) => !day.done.includes(m.id));
  const done = mission && day ? missionProgress(mission, day.counts) : 0;

  const radius = Math.hypot(window.width, window.height);
  return (
    <View style={styles.root}>
      {/* Der Hof füllt den ganzen Schirm; neu aufgebaut, wenn sich der Fortschritt ändert (die Kulisse ist gebacken) */}
      {clean !== null && (
        <StartYard
          key={clean}
          width={window.width}
          height={window.height}
          dirt={1 - Math.min(clean, CLEAN_WORLDS) / CLEAN_WORLDS}
          enabled={!waveFrom}
          onHit={(i) => openBin(i)}
        />
      )}
      {clean !== null &&
        YARD_AREAS.map((area, i) => (
          <BinSign
            key={area}
            area={area}
            rect={yard.binRects[i]}
            s={s}
            label={t(`nav.${area}`)}
            dot={area === "online" && duels > 0}
            delay={140 + i * 90}
            onPress={() => openBin(i)}
          />
        ))}
      <View pointerEvents="box-none" style={{ width: WIDTH * s, height: HEIGHT * s }}>
        {/* Titel mit Recycling-Zeichen */}
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel="Dunk the Junk!"
          pointerEvents="none"
          style={[styles.title, { top: 112 * s }]}
        >
          <View style={{ width: 44 * s, height: 44 * s, alignItems: "center", justifyContent: "center" }}>
            <MaterialCommunityIcons name="recycle" size={40 * s} color="#3BA53A" style={styles.recycle} />
          </View>
          <Image source={TITLE} contentFit="contain" style={{ width: 200 * s, height: 96 * s }} />
        </View>

        <Part part="spieler" s={s} from="top" delay={0} label={`${t("header.level.title", { n: level })}, ${number(xpIntoLevel)} / ${number(nextLevelXP - levelStartXP)} XP`} onPress={() => router.push("/belohnungen")}>
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.plank, { paddingHorizontal: 14 * s, paddingBottom: 4 * s, gap: 2 * s }]}>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.woodText, { fontSize: 17 * s }]}>
              {t("header.level.title", { n: level })}
            </Text>
            <View style={[styles.xpTrack, { height: 13 * s, borderRadius: 7 * s }]}>
              <View style={[styles.xpFill, { width: `${Math.max(4, Math.min(100, (xpIntoLevel / Math.max(1, nextLevelXP - levelStartXP)) * 100))}%` }]} />
              <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.xpText, { fontSize: 9.5 * s }]}>
                {number(xpIntoLevel)} / {number(nextLevelXP - levelStartXP)} XP
              </Text>
            </View>
          </View>
        </Part>
        <Part part="sterne" s={s} from="top" delay={60} label={`${t("common.stars")}: ${stars}`} onPress={() => router.push("/belohnungen")}>
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.chip, { gap: 3 * s, paddingBottom: 3 * s }]}>
            <MaterialCommunityIcons name="star" size={21 * s} color="#FFC400" style={styles.iconShadow} />
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.woodText, { fontSize: 17 * s }]}>
              {number(stars)}
            </Text>
          </View>
        </Part>
        <Part
          part="flamme"
          s={s}
          from="top"
          delay={90}
          label={`${flame.count} ${t("home.daysInRow")}${flame.status === "atRisk" ? `. ${t("home.flameAtRisk")}` : ""}`}
          onPress={() => open(screenOf(266, 79), CREAM, "/missionen")}
        >
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.chip, { gap: 2 * s, paddingBottom: 3 * s }]}>
            <MaterialCommunityIcons
              name="fire"
              size={22 * s}
              color={flame.count === 0 ? "#9C8A6A" : flame.status === "atRisk" ? "#F2A33A" : "#FF6A1A"}
              style={styles.iconShadow}
            />
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.woodText, { fontSize: 17 * s }]}>
              {flame.count}
            </Text>
          </View>
        </Part>
        <Part part="zahnrad" s={s} from="top" delay={120} label={t("home.settings")} onPress={() => router.push("/einstellung")}>
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.gear, { paddingBottom: 3 * s }]}>
            <MaterialCommunityIcons name="cog" size={26 * s} color={INK} />
          </View>
        </Part>

        {/* Werfen: Trick-Level zum Ausprobieren */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("start.throw")}
          onPress={() => {
            sfx("tap");
            tapHaptic();
            router.push("/trickmodus");
          }}
          style={({ pressed }) => [styles.throwBtn, { left: 14 * s, top: 668 * s, width: 104 * s, height: 56 * s }, pressed && styles.down]}
        >
          <Image source={BLUE_BUTTON} contentFit="fill" style={StyleSheet.absoluteFill as ImageStyle} />
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[styles.throwText, { fontSize: 19 * s, paddingHorizontal: 12 * s, paddingBottom: 3 * s }]}
          >
            {t("start.throw").toUpperCase()}
          </Text>
        </Pressable>

        <Part part="mission" s={s} from="left" delay={420} label={t("mission.title")} onPress={() => open(screenOf(235, 714), CREAM, "/missionen")}>
          <MaterialCommunityIcons name="gift" size={32 * s} color="#D9472F" style={[on("mission", [142, 697, 38, 36]), styles.gift]} />
          <View style={[on("mission", [182, 682, 148, 64]), styles.mission]}>
            <Text allowFontScaling={false} style={[styles.missionTitle, { fontSize: 13.5 * s }]}>
              {t("mission.one")}
            </Text>
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.missionText, { fontSize: 11 * s }]}>
              {mission ? missionText(mission) : t("mission.allDone")}
            </Text>
            <View style={[styles.progressRow, { gap: 7 * s }]}>
              <View style={[styles.track, { height: 9 * s, borderRadius: 5 * s }]}>
                <View style={[styles.fill, { width: `${mission ? Math.max((done / mission.goal) * 100, 5) : 100}%` }]} />
              </View>
              {mission && (
                <Text allowFontScaling={false} style={[styles.count, { fontSize: 11 * s }]}>
                  {done} / {mission.goal}
                </Text>
              )}
            </View>
          </View>
        </Part>

        {waveFrom && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: waveFrom.x - radius - (window.width - WIDTH * s) / 2,
              top: waveFrom.y - radius - (window.height - HEIGHT * s) / 2,
              width: radius * 2,
              height: radius * 2,
              borderRadius: radius,
              backgroundColor: waveFrom.color,
              opacity: wave.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 0.9, 1] }),
              transform: [{ scale: wave.interpolate({ inputRange: [0, 1], outputRange: [0.04, 1] }) }],
            }}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#7FB347" },
  center: { justifyContent: "center" },
  plank: { justifyContent: "center" },
  chip: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  woodText: { fontFamily: "Fredoka_700Bold", color: INK },
  iconShadow: { textShadowColor: "rgba(74,43,20,0.55)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1 },
  xpTrack: { backgroundColor: "#7A4E2A", borderWidth: 1, borderColor: "#5A3517", overflow: "hidden", justifyContent: "center" },
  xpFill: { position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: "#56C23F" },
  xpText: { fontFamily: "Fredoka_700Bold", color: "#FFFFFF", textAlign: "center", textShadowColor: "rgba(0,0,0,0.45)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1 },
  title: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  // weißer Rand ums Zeichen (wie im Entwurf)
  recycle: { textShadowColor: "#FFFFFF", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 4 },
  sign: { flexDirection: "row", alignItems: "center", justifyContent: "center" },
  signIcon: { textShadowColor: "rgba(255,240,210,0.9)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 3 },
  signText: { flexShrink: 1, fontFamily: "Fredoka_700Bold", color: INK },
  gear: { alignItems: "center", justifyContent: "center" },
  binIcon: { position: "absolute", alignItems: "center", justifyContent: "center" },
  binIconShadow: { opacity: 0.92, textShadowColor: "rgba(0,0,0,0.28)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 },
  dot: { position: "absolute", backgroundColor: "#E2483D", borderWidth: 2, borderColor: "#FFFFFF" },
  throwBtn: { position: "absolute", alignItems: "center", justifyContent: "center" },
  throwText: { fontFamily: "Fredoka_700Bold", color: "#FFFFFF", textShadowColor: "#1D4470", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 0 },
  down: { transform: [{ scale: 0.94 }] },
  mission: { justifyContent: "center", paddingLeft: 2 },
  gift: { textAlign: "center", textShadowColor: "rgba(90,53,23,0.35)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 },
  missionTitle: { fontFamily: "Fredoka_700Bold", color: WOOD_INK },
  missionText: { fontFamily: "Fredoka_600SemiBold", color: WOOD_INK },
  progressRow: { flexDirection: "row", alignItems: "center", marginTop: 3 },
  track: { flex: 1, backgroundColor: "#E3C99A", borderWidth: 1, borderColor: "#B98A55", overflow: "hidden" },
  fill: { height: "100%", backgroundColor: "#56C23F" },
  count: { fontFamily: "Fredoka_600SemiBold", color: WOOD_INK },
});
