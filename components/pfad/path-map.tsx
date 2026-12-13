// Datei: components/pfad/path-map.tsx — der Lernpfad als Gipfel-Karte
//
// Sechs gezeichnete Bilder, eines je Welt (game/path-layout.ts): jedes dritte Stück Stein ist ein Level, 1 unten bis 40 am Schloss.
// Darüber liegen je Stein eine Nummer (gesperrt: dunkel mit Schloss), Sterne, Krone beim Boss und
// „Los!“ an der aktuellen Station. Die Welt steht im Schild oben (app/kampagne.tsx).

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { tapHaptic } from "@/components/ui/press";
import { type CampaignStars, isMixedStation, isUnlocked, type Station, STATIONS, type World, WORLDS } from "@/game/campaign";
import { PATH_HEIGHT, PATH_WIDTH, type Stone, STONES, TILE_HEIGHTS, WORLD_TOPS } from "@/game/path-layout";
import type { TranslationKey } from "@/i18n";
import { useAppSettings, useI18n } from "@/providers/app-settings";
import { sfx } from "@/utils/sfx";

/** Die Karte: je Welt ein Bild, von oben (Welt 6) nach unten (Welt 1), siehe game/path-layout.ts. */
const TILES: number[] = [
  require("@/assets/pfad/karte-1.jpg"),
  require("@/assets/pfad/karte-2.jpg"),
  require("@/assets/pfad/karte-3.jpg"),
  require("@/assets/pfad/karte-4.jpg"),
  require("@/assets/pfad/karte-5.jpg"),
  require("@/assets/pfad/karte-6.jpg"),
  require("@/assets/pfad/karte-7.jpg"),
  require("@/assets/pfad/karte-8.jpg"),
];

/** Schlüssel des Namens der Station (nur für Vorleser): Schwierigkeit bzw. Spielart. */
function labelKey(world: World, station: Station, index: number): TranslationKey {
  if (station.kind === "boss") return "path.boss";
  if (station.kind === "survival") return "path.survival";
  if (station.kind === "time") return "path.time";
  if (world.newBins.length === 0) return isMixedStation(station) ? "path.mixed" : "path.trap";
  return `path.${station.upTo}` as TranslationKey;
}

/** Nummer einer Station im ganzen Pfad (1…116), wie auf den Steinen. */
export function stationNumber(id: string): number {
  return STATIONS.findIndex((s) => s.id === id) + 1;
}

/** Höhe einer Station im Pfad (Bildpunkte) – zum Hinscrollen. */
export function stationY(id: string): number | undefined {
  return STONES[stationNumber(id) - 1]?.y;
}

/** Oberkante einer Welt (Karten-Einheiten): Oberkante ihres Bildes. */
export function worldTop(world: World): number {
  return WORLD_TOPS[world.index] ?? 0;
}

export const pathScale = (width: number) => width / PATH_WIDTH;

export function PathMap({
  stars,
  current,
  width,
  onStation,
}: {
  stars: CampaignStars;
  current: Station;
  /** Breite der Karte in Punkten (ganzer Bildschirm). */
  width: number;
  onStation: (station: Station) => void;
}) {
  const { t } = useI18n();
  const s = pathScale(width);
  return (
    <View style={{ width, height: PATH_HEIGHT * s, overflow: "hidden" }}>
      {TILES.map((tile, i) => (
        <Image
          key={i}
          source={tile}
          contentFit="fill"
          // ein Punkt Überlappung, damit zwischen den Kacheln nie eine Naht blitzt
          style={{ position: "absolute", left: 0, top: TILE_HEIGHTS.slice(0, i).reduce((a, b) => a + b, 0) * s, width, height: TILE_HEIGHTS[i] * s + 1 }}
          accessibilityIgnoresInvertColors
        />
      ))}
      {/* Von oben nach unten gezeichnet: untere (nähere) Steine liegen vorn */}
      {WORLDS.flatMap((world) => world.stations.map((station, i) => ({ world, station, i })))
        .reverse()
        .map(({ world, station, i }) => {
          const stone = STONES[stationNumber(station.id) - 1];
          if (!stone) return null;
          return (
            <Spot
              key={station.id}
              number={stationNumber(station.id)}
              label={t(labelKey(world, station, i))}
              station={station}
              scale={s}
              stone={stone}
              stars={stars[station.id] ?? 0}
              unlocked={isUnlocked(stars, station.id)}
              isCurrent={station.id === current.id}
              onPress={() => onStation(station)}
            />
          );
        })}
    </View>
  );
}

function Spot({
  number,
  label,
  station,
  scale,
  stone,
  stars,
  unlocked,
  isCurrent,
  onPress,
}: {
  number: number;
  label: string;
  station: Station;
  scale: number;
  stone: Stone;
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
        Animated.timing(hop, { toValue: -7, duration: 380, easing: Easing.out(Easing.quad), useNativeDriver: true }),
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

  /** Tippfläche: so groß wie der Stein, aber nie kleiner als ein Finger braucht. */
  const w = Math.max(stone.w * scale, 38);
  const h = Math.max(stone.w * scale * 0.62, 28);
  /** Nummern-Knopf, mittig auf dem Stein und deutlich kleiner als er (der Stein bleibt als Rand sichtbar). */
  const d = Math.max(Math.min(stone.w * scale * 0.56, 40), 24);
  return (
    <View
      pointerEvents="box-none"
      style={{ position: "absolute", width: w, height: h, left: stone.x * scale - w / 2, top: stone.y * scale - h / 2 }}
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
          tapHaptic();
          if (!unlocked) return;
          sfx("tap");
          onPress();
        }}
        style={styles.spot}
      >
        {isCurrent && <View pointerEvents="none" style={[styles.glow, { width: w, height: h, borderRadius: h / 2 }]} />}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.knob,
            { width: d, height: d, borderRadius: d / 2 },
            boss && styles.knobBoss,
            !unlocked && styles.knobLocked,
            boss && !unlocked && styles.knobBossLocked,
            { transform: [{ translateY: Animated.add(hop, lift.interpolate({ inputRange: [0, 1], outputRange: [0, -6] })) }, { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] }) }] },
          ]}
        >
          <AppText maxFontSizeMultiplier={1} style={[styles.number, { fontSize: d * 0.5, lineHeight: d * 0.62 }, !unlocked && styles.numberLocked]}>
            {number}
          </AppText>
          {!unlocked && <MaterialCommunityIcons name="lock" size={d * 0.45} color="#F4E7CC" style={styles.lock} />}
          {boss && <MaterialCommunityIcons name="crown" size={d * 0.7} color="#FFD23E" style={[styles.crown, { top: -d * 0.52 }]} />}
        </Animated.View>
      </Pressable>
      {unlocked && stars > 0 && (
        <Animated.View pointerEvents="none" style={[styles.stars, { top: h / 2 + d / 2 - 5, opacity: pop, transform: [{ scale: pop }] }]}>
          <View style={styles.starPill}>
            {[0, 1, 2].map((k) => (
              <MaterialCommunityIcons key={k} name="star" size={Math.max(d * 0.46, 13)} color={k < stars ? "#FFC400" : "#8C7A5E"} />
            ))}
          </View>
        </Animated.View>
      )}
      {isCurrent && unlocked && stars < 3 && (
        <Animated.View pointerEvents="none" style={[styles.goWrap, { bottom: h / 2 + d / 2 + (boss ? d * 0.5 : 2), transform: [{ translateY: hop }] }]}>
          <View style={styles.go}>
            <AppText variant="label" color="#4A2A00" style={styles.goText}>
              {t("campaign.go").toUpperCase()}
            </AppText>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  spot: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  glow: { position: "absolute", boxShadow: "0px 0px 16px 6px rgba(255,225,90,0.95)" },
  knob: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2.5,
    borderColor: "#FFF3D6",
    backgroundColor: "#2F9E4F",
    boxShadow: "0px 3px 0px rgba(40,25,10,0.55)",
  },
  knobBoss: { backgroundColor: "#C23B2B", borderColor: "#FFD23E" },
  knobLocked: { backgroundColor: "#5C5A63", borderColor: "#C9C3B6" },
  knobBossLocked: { backgroundColor: "#7A423B", borderColor: "#FFD23E" },
  number: { color: "#FFFFFF", fontWeight: "900", textAlign: "center" },
  numberLocked: { color: "#EDE6D8" },
  lock: { position: "absolute", right: -6, bottom: -5 },
  crown: { position: "absolute" },
  stars: { position: "absolute", left: -12, right: -12, alignItems: "center" },
  starPill: { flexDirection: "row", paddingHorizontal: 4, borderRadius: 10, backgroundColor: "rgba(52,32,14,0.85)" },
  goWrap: { position: "absolute", left: -30, right: -30, alignItems: "center" },
  go: {
    paddingHorizontal: 10,
    paddingVertical: 1,
    borderRadius: 12,
    borderWidth: 2.5,
    borderColor: "#5B3A1D",
    backgroundColor: "#FFE9A6",
  },
  goText: { fontSize: 14, lineHeight: 18, fontWeight: "900" },
});
