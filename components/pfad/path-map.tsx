// Datei: components/pfad/path-map.tsx — der Lernpfad als ein durchgehendes Bild
//
// Vier Welt-Bilder (assets/pfad) liegen ohne Naht übereinander (Welt 4 oben, Welt 1 unten, siehe
// game/path-layout.ts). Schilder und Steine sind im Bild gezeichnet. Angetippt wird nur der Stein:
// Maus drüber oder Finger drauf → heller Rand, das Schild daneben wippt. Darüber liegen nur kleine
// Zeichen: Schloss (gesperrt), Sterne, „Los!“ an der aktuellen Station.

import { Image } from "expo-image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";

import { STONES as STONE_IMAGES } from "@/components/pfad/stone-images";
import { AppText } from "@/components/ui/app-text";
import { tapHaptic } from "@/components/ui/press";
import { type CampaignStars, isUnlocked, type Station, STATIONS, type World, WORLDS } from "@/game/campaign";
import { BAKED_SIGNS, PATH_BOXES, PATH_HEIGHT, PATH_WIDTH, pathPoint, stonePoint } from "@/game/path-layout";
import { useAppSettings, useI18n } from "@/providers/app-settings";
import type { TranslationKey } from "@/i18n";
import { sfx } from "@/utils/sfx";

const IMAGES: Record<number, number> = {
  1: require("@/assets/pfad/welt1.jpg"),
  2: require("@/assets/pfad/welt2.jpg"),
  3: require("@/assets/pfad/welt3.jpg"),
  4: require("@/assets/pfad/welt4.jpg"),
};

/** Schlüssel des Namens der Station (nur für Vorleser): Schwierigkeit bzw. Spielart. */
function labelKey(world: World, station: Station, index: number): TranslationKey {
  if (station.kind === "boss") return "path.boss";
  if (station.kind === "survival") return "path.survival";
  if (station.kind === "time") return "path.time";
  if (world.newBins.length === 0) return index === world.stations.length - 2 ? "path.mixed" : "path.trap";
  return `path.${station.upTo}` as TranslationKey;
}

/** Nummer einer Station im ganzen Pfad (1…40), wie auf den Schildern. */
export function stationNumber(id: string): number {
  return STATIONS.findIndex((s) => s.id === id) + 1;
}

/** Höhe einer Station im Pfad (Bildpunkte) – zum Hinscrollen. */
export function stationY(id: string): number | undefined {
  for (const world of WORLDS) {
    const i = world.stations.findIndex((s) => s.id === id);
    if (i >= 0) return pathPoint(world.index, i)?.y;
  }
  return undefined;
}

export const pathScale = (width: number) => width / PATH_WIDTH;

export function PathMap({
  stars,
  current,
  width,
  onStation,
  onWorldY,
}: {
  stars: CampaignStars;
  current: Station;
  /** Breite der Karte in Punkten (ganzer Bildschirm). */
  width: number;
  onStation: (station: Station) => void;
  /** Oberkante jeder Welt im Pfad (Punkte, relativ zur Karte). */
  onWorldY: (index: number, y: number) => void;
}) {
  const { t } = useI18n();
  const s = pathScale(width);
  return (
    <View style={{ width, height: PATH_HEIGHT * s }}>
      {PATH_BOXES.map((box) => (
        <Image
          key={box.index}
          source={IMAGES[box.index]}
          contentFit="fill"
          style={{ position: "absolute", left: 0, top: box.top * s, width, height: box.height * s + 1 }}
          accessibilityIgnoresInvertColors
          onLayout={() => onWorldY(box.index, box.top * s)}
        />
      ))}
      {WORLDS.map((world) =>
        world.stations.slice(0, BAKED_SIGNS).map((station, i) => {
          const sign = pathPoint(world.index, i);
          const stone = stonePoint(world.index, i);
          const img = STONE_IMAGES[world.index]?.[i];
          if (!sign || !stone || !img) return null;
          return (
            <Spot
              key={station.id}
              number={stationNumber(station.id)}
              label={t(labelKey(world, station, i))}
              station={station}
              scale={s}
              stone={stone}
              sprite={img.image}
              w={img.box[2]}
              h={img.box[3]}
              dx={sign.x - stone.x}
              dy={sign.y - stone.y}
              stars={stars[station.id] ?? 0}
              unlocked={isUnlocked(stars, station.id)}
              isCurrent={station.id === current.id}
              onPress={() => onStation(station)}
            />
          );
        }),
      )}
    </View>
  );
}

function Spot({
  number,
  label,
  station,
  scale,
  stone,
  sprite,
  w,
  h,
  dx,
  dy,
  stars,
  unlocked,
  isCurrent,
  onPress,
}: {
  number: number;
  label: string;
  station: Station;
  scale: number;
  /** Mitte des Steins in Pfad-Bildpunkten. */
  stone: { x: number; y: number };
  /** Der ausgeschnittene Stein selbst (hebt sich beim Drüberfahren). */
  sprite: number;
  w: number;
  h: number;
  /** Schild relativ zur Steinmitte. */
  dx: number;
  dy: number;
  stars: number;
  unlocked: boolean;
  isCurrent: boolean;
  onPress: () => void;
}) {
  const { t } = useI18n();
  const { reduceMotion } = useAppSettings();
  const [hop] = useState(() => new Animated.Value(0));
  const [lift] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!isCurrent || reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hop, { toValue: -9, duration: 380, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(hop, { toValue: 0, duration: 380, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.delay(700),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      hop.setValue(0);
    };
  }, [isCurrent, reduceMotion, hop]);
  const raise = (to: number) => {
    Animated.spring(lift, { toValue: to, friction: 5, tension: 160, useNativeDriver: true }).start();
  };

  // Neue Sterne (zurück aus der Runde): springen kurz auf
  const [pop] = useState(() => new Animated.Value(1));
  const seenStars = useRef(stars);
  useLayoutEffect(() => {
    const more = stars > seenStars.current;
    seenStars.current = stars;
    if (!more || reduceMotion) return;
    pop.setValue(0);
    Animated.sequence([
      Animated.delay(350),
      Animated.spring(pop, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();
  }, [stars, reduceMotion, pop]);

  const boss = station.kind === "boss";
  const goal =
    station.kind === "time"
      ? t("campaign.a11y.goalTime", { goal: station.goal, total: station.total })
      : station.kind === "survival"
        ? t("campaign.a11y.goalSurvival", { goal: station.goal })
        : boss
          ? t("campaign.a11y.goalBoss", { goal: station.goal, total: station.total })
          : t("campaign.goal", { goal: station.goal, total: station.total });
  const name = `${t("campaign.station", { id: number })}, ${label}`;
  const a11y = unlocked
    ? `${name}, ${t("common.starsOf", { n: stars })}, ${goal}`
    : `${name}, ${t("campaign.locked")}`;

  const cx = w / 2;
  const cy = h / 2;
  const k = unlocked ? 1 : 0.5;
  return (
    <View
      pointerEvents="box-none"
      style={[
        { position: "absolute", width: w, height: h },
        { left: stone.x * scale - cx, top: stone.y * scale - cy, transform: [{ scale }], transformOrigin: `${cx}px ${cy}px` },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={a11y}
        accessibilityState={{ disabled: !unlocked }}
        onHoverIn={() => raise(1)}
        onHoverOut={() => raise(0)}
        onPressIn={() => raise(1)}
        onPressOut={() => raise(0)}
        onPress={() => {
          if (!unlocked) {
            // Gesperrt: spürbar antworten (Schild wackelt), Grund steht im Vorlese-Text
            tapHaptic();
            return;
          }
          sfx("tap");
          tapHaptic();
          onPress();
        }}
        style={{ position: "absolute", left: 0, top: 0, width: w, height: h }}
      >
        {/* Leuchten und Schatten unter dem Stein */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: 6,
            top: 6,
            width: w - 12,
            height: h - 12,
            borderRadius: h / 2,
            opacity: lift,
            boxShadow: unlocked ? "0px 0px 22px 8px rgba(255,225,90,0.95)" : "0px 0px 18px 6px rgba(255,255,255,0.75)",
          }}
        />
        {/* Der Stein selbst: hebt sich, wird größer, federt */}
        <Animated.View
          pointerEvents="none"
          style={{
            width: w,
            height: h,
            transform: [
              { translateY: Animated.add(lift.interpolate({ inputRange: [0, 1], outputRange: [0, -16 * k] }), hop.interpolate({ inputRange: [-9, 0], outputRange: [-5, 0] })) },
              { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1 + 0.1 * k] }) },
            ],
          }}
        >
          <Image source={sprite} contentFit="fill" style={{ width: w, height: h }} accessibilityIgnoresInvertColors />
          {!unlocked && (
            <View style={styles.lock}>
              <AppText style={styles.lockEmoji}>🔒</AppText>
            </View>
          )}
        </Animated.View>
      </Pressable>
      {/* Das Schild wippt, wenn man über dem Stein ist */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.sign,
          {
            left: cx + dx - 50,
            top: cy + dy - 45,
            transform: [
              { translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) },
              { rotate: lift.interpolate({ inputRange: [0, 0.5, 1], outputRange: ["0deg", "-3deg", "0deg"] }) },
            ],
          },
        ]}
      >
        {isCurrent && unlocked && stars < 3 && (
          <Animated.View style={[styles.goWrap, { transform: [{ translateY: hop }] }]}>
            <View style={styles.go}>
              <AppText variant="label" color="#4A2A00" style={styles.goText}>
                {t("campaign.go").toUpperCase()}
              </AppText>
            </View>
          </Animated.View>
        )}
        {unlocked && (stars > 0 || isCurrent) && (
          <Animated.View style={[styles.stars, { opacity: pop, transform: [{ scale: pop }] }]}>
            <AppText style={styles.starText}>
              {"★".repeat(stars)}
              <AppText style={styles.starEmpty}>{"★".repeat(3 - stars)}</AppText>
            </AppText>
          </Animated.View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Fläche des gezeichneten Schilds (nur als Bezugspunkt für die Zeichen). */
  sign: { position: "absolute", width: 100, height: 90 },
  /** Dezentes Schloss in der Mitte des Steins. */
  lock: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  lockEmoji: { fontSize: 22, lineHeight: 26, opacity: 0.8 },
  goWrap: { position: "absolute", top: -42, left: -12, right: -12, alignItems: "center" },
  go: {
    paddingHorizontal: 16,
    paddingVertical: 3,
    borderRadius: 16,
    borderWidth: 3.5,
    borderColor: "#5B3A1D",
    backgroundColor: "#FFE9A6",
  },
  goText: { fontSize: 19, lineHeight: 23, fontWeight: "900" },
  stars: { position: "absolute", left: -20, right: -20, top: 76, alignItems: "center" },
  starText: {
    fontSize: 26,
    lineHeight: 30,
    color: "#FFC400",
    letterSpacing: 2,
    textShadowColor: "#4B2E14",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 2,
  },
  starEmpty: { color: "rgba(255,244,220,0.75)" },
});
