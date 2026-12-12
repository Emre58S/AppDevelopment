// Datei: app/start.tsx — Startschirm nach Entwurf (Nutzer, 13.12.), Low-Poly-Stil wie der Pfad
//
// Garten mit drei Tonnen: gelb = Regal, blau = Online, grün = Pfad. Antippen oder den Papierball
// darauf werfen öffnet den Bereich. Der Garten wird mit jeder geschafften Welt sauberer (garten-0 …
// garten-6, tools/start-bilder.ps1). Kopf (Spieler, Sterne, Zahnrad) und Tagesmission sind Bilder aus
// dem Entwurf (tools/start-sprites.mjs). Alle Maße unten sind Punkte im Entwurf (357 × 773).

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { type Href, router, useFocusEffect } from "expo-router";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, type GestureResponderEvent, type ImageStyle, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { tapHaptic } from "@/components/ui/press";
import { cleanWorlds } from "@/game/campaign";
import { type Mission, type MissionDay, missionProgress } from "@/game/missions";
import { useAppSettings, useI18n } from "@/providers/app-settings";
import { fetchOpenChallenges, leaderboardReady } from "@/utils/leaderboard";
import { playMusic, refreshMusicSetting } from "@/utils/music";
import { refreshSfxSetting, sfx } from "@/utils/sfx";
import { getCampaignStars, getLevelProgress, getMissionDay, getNumber, StorageKeys } from "@/utils/storage";

/** Garten je geschaffter Welt: 0 = vermüllt und neblig … 6 = Regenbogen und Solardach. */
const GARDENS = [
  require("../assets/start/garten-0.jpg"),
  require("../assets/start/garten-1.jpg"),
  require("../assets/start/garten-2.jpg"),
  require("../assets/start/garten-3.jpg"),
  require("../assets/start/garten-4.jpg"),
  require("../assets/start/garten-5.jpg"),
  require("../assets/start/garten-6.jpg"),
];
const TITLE = require("../assets/start/titel.png");
const BALL = require("../assets/online/ball.png");
const WIDTH = 357;
const HEIGHT = 773;

const NAVY = "#3E4D72";
const CREAM = "#FFF8E6";
const INK = "#33313F";

type Box = [x: number, y: number, width: number, height: number];

/** Ausgeschnittene Teile des Entwurfs mit ihrer Lage (wie in tools/start-sprites.mjs). */
const PARTS = {
  spieler: { image: require("../assets/start/spieler.png"), box: [14, 47, 193, 70] as Box },
  sterne: { image: require("../assets/start/sterne.png"), box: [197, 53, 90, 46] as Box },
  zahnrad: { image: require("../assets/start/zahnrad.png"), box: [294, 50, 53, 58] as Box },
  mission: { image: require("../assets/start/mission.png"), box: [124, 670, 223, 89] as Box },
};

type Area = "regal" | "online" | "pfad";
type BinDef = {
  area: Area;
  body: number;
  lid: number;
  /** Mitte der Tonne (x im Entwurf). */
  cx: number;
  /** Breite / Höhe des Bilds (die Tonnen sind leicht schräg gezeichnet, die mittlere schmaler). */
  aspect: number;
  /** Kante des Schilds (dunkle Tonnenfarbe). */
  edge: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  /** Farbe der Welle beim Öffnen. */
  color: string;
  href: Href;
};
const BINS: BinDef[] = [
  { area: "regal", body: require("../assets/start/tonne-gelb.png"), lid: require("../assets/start/tonne-gelb-deckel.png"), cx: 98, aspect: 652 / 868, edge: "#E0A11B", icon: "book-open-page-variant", color: "#FFC12E", href: "/buch" },
  { area: "online", body: require("../assets/start/tonne-blau.png"), lid: require("../assets/start/tonne-blau-deckel.png"), cx: 178, aspect: 570 / 867, edge: "#2F6FC0", icon: "earth", color: "#3D82D9", href: "/bereiche?start=online" },
  { area: "pfad", body: require("../assets/start/tonne-gruen.png"), lid: require("../assets/start/tonne-gruen-deckel.png"), cx: 258, aspect: 651 / 867, edge: "#3E9B35", icon: "map-legend", color: "#56C23F", href: "/bereiche?start=pfad" },
];
/** Tonnen: Höhe, Oberkante, Anteil des Deckels am Bild (tools/start-bilder.ps1). */
const BIN_H = 108;
const BIN_TOP = 330;
const LID_PART = 0.16;
/** Papierball (Mitte, Radius). */
const BALL_X = 76;
const BALL_Y = 612;
const BALL_R = 22;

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

/** Tonne als Knopf: steht im Garten, Deckel klappt beim Antippen oder Treffer auf, Schild darunter. */
function Bin({
  bin,
  s,
  label,
  dot,
  delay,
  pop,
  onPress,
}: {
  bin: BinDef;
  s: number;
  label: string;
  dot?: boolean;
  delay: number;
  /** Zähler: jede Erhöhung lässt die Tonne federn und den Deckel aufklappen (Treffer mit dem Ball). */
  pop: number;
  onPress: () => void;
}) {
  const { reduceMotion } = useAppSettings();
  const [enter] = useState(() => new Animated.Value(0));
  const [squash] = useState(() => new Animated.Value(1));
  const [lid] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduceMotion) {
      enter.setValue(1);
      return;
    }
    Animated.spring(enter, { toValue: 1, delay, speed: 10, bounciness: 10, useNativeDriver: true }).start();
  }, [enter, delay, reduceMotion]);
  const bounce = useCallback(() => {
    if (reduceMotion) return;
    squash.setValue(0.9);
    Animated.spring(squash, { toValue: 1, speed: 26, bounciness: 16, useNativeDriver: true }).start();
    lid.setValue(0);
    Animated.sequence([
      Animated.timing(lid, { toValue: 1, duration: 120, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(lid, { toValue: 0, speed: 14, bounciness: 12, useNativeDriver: true }),
    ]).start();
  }, [lid, squash, reduceMotion]);
  useEffect(() => {
    if (pop > 0) bounce();
  }, [pop, bounce]);

  const h = BIN_H * s;
  const w = BIN_H * bin.aspect * s;
  const left = bin.cx * s - w / 2;
  const top = BIN_TOP * s;
  const rise = enter.interpolate({ inputRange: [0, 1], outputRange: [60 * s, 0] });
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={{
          position: "absolute",
          left,
          top,
          width: w,
          height: h,
          opacity: enter,
          // federt vom Boden aus (unten fest)
          transform: [{ translateY: rise }, { translateY: h / 2 }, { scaleY: squash }, { translateY: -h / 2 }],
        }}
      >
        <Image source={bin.body} contentFit="fill" style={StyleSheet.absoluteFill as ImageStyle} />
        {/* Deckel: hebt sich und kippt nach hinten */}
        <Animated.View
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: w,
            height: h * LID_PART,
            transform: [
              { translateY: lid.interpolate({ inputRange: [0, 1], outputRange: [0, -9 * s] }) },
              { rotate: lid.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "-14deg"] }) },
            ],
          }}
        >
          <Image source={bin.lid} contentFit="fill" style={StyleSheet.absoluteFill as ImageStyle} />
        </Animated.View>
      </Animated.View>
      {/* Schild unter der Tonne */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.sign,
          {
            left: (bin.cx - 40) * s,
            top: (BIN_TOP + BIN_H - 14) * s,
            width: 80 * s,
            height: 34 * s,
            borderRadius: 17 * s,
            borderBottomWidth: 4 * s,
            borderBottomColor: bin.edge,
            gap: 4 * s,
            opacity: enter,
            transform: [{ translateY: rise }],
          },
        ]}
      >
        <MaterialCommunityIcons name={bin.icon} size={17 * s} color={bin.edge} />
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.signText, { fontSize: 16 * s }]}>
          {label}
        </Text>
        {dot ? <View style={[styles.dot, { width: 11 * s, height: 11 * s, borderRadius: 6 * s, top: -3 * s, right: -1 * s }]} /> : null}
      </Animated.View>
      {/* Tippfläche: Tonne und Schild zusammen */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPressIn={bounce}
        onPress={() => {
          sfx("tap");
          tapHaptic();
          onPress();
        }}
        style={{ position: "absolute", left: left - 4 * s, top, width: w + 8 * s, height: h + 24 * s }}
      />
    </>
  );
}

/** Punkte des Wurfbogens (vom Ball nach oben, über die gelbe Tonne in die blaue – wie im Entwurf). */
const DOTS: [number, number][] = (() => {
  const [x0, y0] = [BALL_X, BALL_Y - BALL_R - 8];
  const [cx, cy] = [36, 250];
  const [x1, y1] = [178, BIN_TOP - 8];
  const out: [number, number][] = [];
  for (let i = 1; i <= 15; i++) {
    const t = i / 16;
    out.push([(1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * cy + t * t * y1]);
  }
  return out;
})();

/** Flugbahn eines Wurfs (Verschiebung des Balls in Entwurfs-Punkten). */
type Flight = { x: Animated.AnimatedInterpolation<number>; y: Animated.AnimatedInterpolation<number>; key: number };

export default function StartScreen() {
  const window = useWindowDimensions();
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

  // Farbwelle: wächst vom angetippten Ziel über den Schirm, dann blendet der Bereich ein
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
  const openBin = (bin: BinDef) => open({ x: bin.cx, y: BIN_TOP + 50 }, bin.color, bin.href);

  // Papierball: ziehen und nach oben loslassen wirft ihn auf die Tonne in Wurfrichtung
  const [ball] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));
  const [ballScale] = useState(() => new Animated.Value(1));
  const [hits, setHits] = useState<Record<Area, number>>({ regal: 0, online: 0, pfad: 0 });
  const [flight, setFlight] = useState<Flight | null>(null);
  const flying = useRef(false);
  /** Zähler der Würfe (neuer Schlüssel je Flug, damit die Bahn frisch startet). */
  const flights = useRef(0);
  const throwAt = (bin: BinDef, fromX: number, fromY: number) => {
    flying.current = true;
    sfx("tap");
    const tx = bin.cx - BALL_X;
    const ty = BIN_TOP + 4 - BALL_Y;
    const peak = Math.min(fromY, ty) - 70;
    const progress = new Animated.Value(0);
    // Bogen: x gleichmäßig, y über einen Scheitel (fünf Stützstellen ergeben eine runde Kurve)
    const steps = [0, 0.25, 0.5, 0.75, 1];
    setFlight({
      key: ++flights.current,
      x: progress.interpolate({ inputRange: steps, outputRange: steps.map((p) => fromX + (tx - fromX) * p) }),
      y: progress.interpolate({ inputRange: steps, outputRange: steps.map((p) => (1 - p) * (1 - p) * fromY + 2 * p * (1 - p) * peak + p * p * ty) }),
    });
    Animated.parallel([
      Animated.timing(progress, { toValue: 1, duration: 520, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(ballScale, { toValue: 0.5, duration: 520, useNativeDriver: true }),
    ]).start(() => {
      tapHaptic();
      setHits((h) => ({ ...h, [bin.area]: h[bin.area] + 1 }));
      resetTimer.current = setTimeout(() => {
        openBin(bin);
        // Ball zurück an seinen Platz, sobald der neue Schirm darüber liegt
        resetTimer.current = setTimeout(() => {
          setFlight(null);
          ball.setValue({ x: 0, y: 0 });
          ballScale.setValue(1);
          flying.current = false;
        }, 800);
      }, 160);
    });
  };
  // Ziehen mit dem Finger: Start, letzte Lage und Zeit (für die Wurfgeschwindigkeit)
  const drag = useRef<{ x0: number; y0: number; x: number; y: number; t: number; vx: number; vy: number } | null>(null);
  const grab = {
    onStartShouldSetResponder: () => !flying.current,
    onMoveShouldSetResponder: () => !flying.current,
    onResponderGrant: (e: GestureResponderEvent) => {
      const { pageX, pageY } = e.nativeEvent;
      drag.current = { x0: pageX, y0: pageY, x: pageX, y: pageY, t: e.nativeEvent.timestamp, vx: 0, vy: 0 };
    },
    onResponderMove: (e: GestureResponderEvent) => {
      const d = drag.current;
      if (!d) return;
      const { pageX, pageY } = e.nativeEvent;
      const now = e.nativeEvent.timestamp;
      const dt = Math.max(1, now - d.t);
      // geglättete Geschwindigkeit (Punkte je Millisekunde)
      d.vx = d.vx * 0.5 + ((pageX - d.x) / dt) * 0.5;
      d.vy = d.vy * 0.5 + ((pageY - d.y) / dt) * 0.5;
      d.x = pageX;
      d.y = pageY;
      d.t = now;
      ball.setValue({ x: (pageX - d.x0) / s, y: (pageY - d.y0) / s });
    },
    onResponderRelease: () => release(),
    onResponderTerminate: () => release(),
  };
  function release() {
      const d = drag.current;
      drag.current = null;
      if (!d) return;
      const dx = (d.x - d.x0) / s;
      const dy = (d.y - d.y0) / s;
      // nicht nach oben geworfen → Ball rollt zurück
      if (dy > -24 && d.vy > -0.25) {
        Animated.spring(ball, { toValue: { x: 0, y: 0 }, speed: 18, bounciness: 10, useNativeDriver: true }).start();
        return;
      }
      // wo kreuzt die Wurfrichtung die Reihe der Tonnen?
      const dirX = d.vy < -0.15 ? d.vx / -d.vy : dx / -Math.min(dy, -1);
      const rise = BALL_Y + dy - (BIN_TOP + 40);
      const hitX = BALL_X + dx + dirX * rise;
      const target = BINS.reduce((best, bin) => (Math.abs(bin.cx - hitX) < Math.abs(best.cx - hitX) ? bin : best), BINS[0]);
      throwAt(target, dx, dy);
  }

  const [xp, setXp] = useState(0);
  const [stars, setStars] = useState(0);
  /** Geschaffte Welten → wie sauber der Garten ist (null: noch nicht geladen). */
  const [clean, setClean] = useState<number | null>(null);
  const [day, setDay] = useState<MissionDay | null>(null);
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

  const radius = Math.hypot(WIDTH, HEIGHT) * s;
  return (
    <View style={styles.root}>
      {/* Garten füllt den ganzen Schirm (ohne Rand), der Entwurf liegt mittig darüber */}
      {clean !== null && (
        <Image
          source={GARDENS[Math.min(clean, GARDENS.length - 1)]}
          contentFit="cover"
          contentPosition="bottom"
          transition={250}
          style={StyleSheet.absoluteFill as ImageStyle}
          accessibilityIgnoresInvertColors
        />
      )}
      <View style={{ width: WIDTH * s, height: HEIGHT * s }}>
        {/* Titel mit Recycling-Zeichen */}
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel="Dunk the Junk!"
          pointerEvents="none"
          style={[styles.title, { top: 122 * s }]}
        >
          <View style={{ width: 60 * s, height: 60 * s, alignItems: "center", justifyContent: "center" }}>
            <MaterialCommunityIcons name="recycle" size={54 * s} color="#3BA53A" style={styles.recycle} />
          </View>
          <Image source={TITLE} contentFit="contain" style={{ width: 258 * s, height: 124 * s }} />
        </View>

        {/* Wurfbogen als Hinweis */}
        {DOTS.map(([x, y], i) => (
          <View
            key={i}
            pointerEvents="none"
            style={[styles.arcDot, { left: (x - 2.6) * s, top: (y - 2.6) * s, width: 5.2 * s, height: 5.2 * s, borderRadius: 2.6 * s }]}
          />
        ))}

        {BINS.map((bin, i) => (
          <Bin
            key={bin.area}
            bin={bin}
            s={s}
            label={t(`nav.${bin.area}`)}
            dot={bin.area === "online" && duels > 0}
            delay={140 + i * 90}
            pop={hits[bin.area]}
            onPress={() => openBin(bin)}
          />
        ))}

        <Part part="spieler" s={s} from="top" delay={0} label={t("header.level.title", { n: level })} onPress={() => router.push("/belohnungen")}>
          <View style={[on("spieler", [82, 58, 108, 22]), styles.center, { backgroundColor: NAVY }]}>
            <Text allowFontScaling={false} style={[styles.level, { fontSize: 18.5 * s }]}>
              {t("header.level.title", { n: level })}
            </Text>
          </View>
          <View style={[on("spieler", [82, 83, 109, 20]), styles.xp, { borderRadius: 10 * s }]}>
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.xpText, { fontSize: 11.5 * s }]}>
              {number(xpIntoLevel)} / {number(nextLevelXP - levelStartXP)} XP
            </Text>
          </View>
        </Part>
        <Part part="sterne" s={s} from="top" delay={60} label={`${t("common.stars")}: ${stars}`} onPress={() => router.push("/belohnungen")}>
          <View style={[on("sterne", [237, 64, 38, 22]), styles.center, { backgroundColor: NAVY }]}>
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.level, { fontSize: 18 * s }]}>
              {number(stars)}
            </Text>
          </View>
        </Part>
        <Part part="zahnrad" s={s} from="top" delay={120} label={t("home.settings")} onPress={() => router.push("/einstellung")} />

        {/* Werfen: Trick-Level zum Ausprobieren */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("start.throw")}
          onPress={() => {
            sfx("tap");
            tapHaptic();
            router.push("/trickmodus");
          }}
          style={({ pressed }) => [
            styles.throwBtn,
            { left: 35 * s, top: 662 * s, width: 88 * s, height: 32 * s, borderRadius: 16 * s, borderBottomWidth: 4 * s },
            pressed && styles.down,
          ]}
        >
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.throwText, { fontSize: 16 * s }]}>
            {t("start.throw")}
          </Text>
        </Pressable>

        <Part part="mission" s={s} from="left" delay={420} label={t("mission.title")} onPress={() => open({ x: 235, y: 714 }, CREAM, "/missionen")}>
          <View style={[on("mission", [184, 678, 152, 62]), styles.mission, { backgroundColor: CREAM }]}>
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

        {/* Papierball: ziehen und nach oben loslassen (VoiceOver: die Tonnen sind die Knöpfe) */}
        <Animated.View
          key={flight?.key ?? 0}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          {...(flight ? {} : grab)}
          style={{
            position: "absolute",
            left: (BALL_X - BALL_R) * s,
            top: (BALL_Y - BALL_R) * s,
            width: BALL_R * 2 * s,
            height: BALL_R * 2 * s,
            transform: [
              { translateX: Animated.multiply(flight ? flight.x : ball.x, s) },
              { translateY: Animated.multiply(flight ? flight.y : ball.y, s) },
              { scale: ballScale },
            ],
          }}
        >
          <Image source={BALL} contentFit="contain" style={StyleSheet.absoluteFill as ImageStyle} />
        </Animated.View>

        {waveFrom && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: waveFrom.x * s - radius,
              top: waveFrom.y * s - radius,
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
  level: { fontFamily: "Fredoka_600SemiBold", color: "#FFFFFF" },
  xp: { backgroundColor: "#56C23F", alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  xpText: { fontFamily: "Fredoka_600SemiBold", color: "#FFFFFF" },
  title: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  // weißer Rand ums Zeichen (wie im Entwurf)
  recycle: { textShadowColor: "#FFFFFF", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 4 },
  sign: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    backgroundColor: CREAM,
    boxShadow: "0px 2px 4px rgba(30,30,40,0.25)",
  },
  signText: { flexShrink: 1, fontFamily: "Fredoka_700Bold", color: INK },
  dot: { position: "absolute", backgroundColor: "#E2483D", borderWidth: 2, borderColor: "#FFFFFF" },
  arcDot: { position: "absolute", backgroundColor: "#FFFFFF", boxShadow: "0px 1px 2px rgba(0,0,0,0.25)" },
  throwBtn: { position: "absolute", alignItems: "center", justifyContent: "center", backgroundColor: NAVY, borderColor: "#232E4B" },
  throwText: { fontFamily: "Fredoka_700Bold", color: "#FFFFFF" },
  down: { transform: [{ scale: 0.94 }] },
  mission: { justifyContent: "center", paddingLeft: 6 },
  missionTitle: { fontFamily: "Fredoka_700Bold", color: INK },
  missionText: { fontFamily: "Fredoka_600SemiBold", color: INK },
  progressRow: { flexDirection: "row", alignItems: "center", marginTop: 3 },
  track: { flex: 1, backgroundColor: "#D4D7DE", overflow: "hidden" },
  fill: { height: "100%", backgroundColor: "#56C23F" },
  count: { fontFamily: "Fredoka_600SemiBold", color: INK },
});
