// Datei: app/kampagne.tsx — Bereich „Kampagne“ (Einzelspieler): der Lernpfad
//
// Die Gipfel-Karte über alle sechs Welten (components/pfad/path-map.tsx) mit einem Stein je
// Level. Oben hängt ein Holzschild mit der Welt, in der man gerade scrollt. Beim Öffnen springt
// die Ansicht zur aktuellen Station.

import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { type ComponentRef, useCallback, useEffect, useRef, useState } from "react";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";

import { PathMap, pathScale, stationY, worldTop } from "@/components/pfad/path-map";
import { AppText } from "@/components/ui/app-text";
import { useShell } from "@/components/nav/shell-context";
import { ALL_BINS } from "@/game/bins";
import { type CampaignStars, currentStation, type Station, WORLDS } from "@/game/campaign";
import { useI18n } from "@/providers/app-settings";
import { getCampaignStars, grantCampaignHeadStart } from "@/utils/storage";

/** Schrift mit dunkler Kontur (wie auf den Holzschildern der Vorlage). */
function Outlined({ text, style, width }: { text: string; style: object; width: number }) {
  const offsets: [number, number][] = [
    [-width, 0], [width, 0], [0, -width], [0, width],
    [-width, -width], [width, -width], [-width, width], [width, width],
  ];
  return (
    <View>
      {offsets.map(([x, y], i) => (
        <AppText
          key={i}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={[style, styles.outline, { transform: [{ translateX: x }, { translateY: y }] }]}
          accessibilityElementsHidden
          importantForAccessibility="no"
        >
          {text}
        </AppText>
      ))}
      <AppText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={style}>
        {text}
      </AppText>
    </View>
  );
}

function startStation(station: Station) {
  router.push({ pathname: "/runde", params: { mode: "endless", station: station.id } });
}

export default function KampagneScreen() {
  const { t } = useI18n();
  const [stars, setStars] = useState<CampaignStars | null>(null);
  /** Welt im Holzschild oben (null = die der aktuellen Station). */
  const [shownWorld, setShownWorld] = useState<number | null>(null);
  const shell = useShell();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const plaqueW = Math.min(width * 0.84, 340);
  /** Himmel über der Karte, damit das Holzschild oben das Schloss nicht verdeckt. */
  const sky = insets.top + 6 + plaqueW * (250 / 760);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  // Bereich wieder gewählt (Leiste/Wischen): zur aktuellen Station – nicht beim ersten Aufbau
  const lastTop = useRef(shell.topSignal.pfad);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      // Bestandsspieler: einmalig Welten nach Level vorab freischalten
      grantCampaignHeadStart()
        .catch(() => undefined)
        .then(getCampaignStars)
        .then((s) => active && setStars(s))
        .catch(() => active && setStars({}));
      return () => {
        active = false;
      };
    }, []),
  );

  const current = stars ? currentStation(stars) : null;
  const currentWorld = current ? WORLDS.find((w) => w.stations.some((st) => st.id === current.id)) : undefined;
  const currentId = current?.id;

  /** Höhe der Station im Scroll-Inhalt (Karte beginnt ganz oben). */
  const scrollToCurrent = useCallback(() => {
    if (!currentId) return;
    const y = stationY(currentId);
    if (y === undefined) return;
    scroll.current?.scrollTo({ y: Math.max(0, sky + y * pathScale(width) - height * 0.55), animated: false });
  }, [currentId, width, height, sky]);

  // Einmal zur aktuellen Station scrollen, sobald der Stand da ist
  const scrolledTo = useRef(false);
  useEffect(() => {
    if (scrolledTo.current || !currentId) return;
    scrolledTo.current = true;
    scrollToCurrent();
  }, [currentId, scrollToCurrent]);
  useEffect(() => {
    if (shell.topSignal.pfad === lastTop.current) return;
    lastTop.current = shell.topSignal.pfad;
    scrollToCurrent();
  }, [shell.topSignal.pfad, scrollToCurrent]);

  const shownIndex = shownWorld ?? currentWorld?.index ?? WORLDS[0].index;
  const plaqueWorld = WORLDS.find((w) => w.index === shownIndex) ?? WORLDS[0];
  /** Das Schild zeigt die Welt, in der man gerade scrollt (Welt 6 liegt oben, Welt 1 unten). */
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    // Messpunkt wandert mit: ganz oben nahe am Schild, ganz unten nahe am unteren Rand
    const p = Math.min(1, Math.max(0, contentOffset.y / Math.max(1, contentSize.height - layoutMeasurement.height)));
    const y = (contentOffset.y + sky + p * (height * 0.8 - sky) - sky) / pathScale(width);
    let idx = WORLDS[WORLDS.length - 1].index;
    let best = -1;
    for (const w of WORLDS) {
      const top = worldTop(w);
      if (top <= y && top > best) {
        best = top;
        idx = w.index;
      }
    }
    if (idx !== shownIndex) setShownWorld(idx);
  };

  const tricky = plaqueWorld.newBins.length === 0;
  const title = `${t("campaign.world", { n: plaqueWorld.index })}: ${t(`path.land${plaqueWorld.index}` as "path.land1")}`;
  const sub = tricky
    ? t("path.sub6")
    : plaqueWorld.bins
        .map((k) => ALL_BINS.find((b) => b.key === k))
        .filter((b) => !!b)
        .map((b) => t(b.labelKey))
        .join(" & ");

  return (
    <View style={styles.screen}>
      <ScrollView
        ref={scroll}
        onScroll={onScroll}
        scrollEventThrottle={64}
        bounces={false}
        overScrollMode="never"
      >
        <View style={[styles.sky, { height: sky }]} />
        {stars && current && (
          <PathMap
            stars={stars}
            current={current}
            width={width}
            onStation={startStation}
          />
        )}
      </ScrollView>
      <View pointerEvents="none" style={[styles.plaqueWrap, { top: insets.top + 6 }]}>
        <View
          style={{ width: plaqueW, height: plaqueW * (250 / 760) }}
          accessible
          accessibilityRole="header"
          accessibilityLabel={`${title}. ${sub}`}
        >
          {/* Holzbrett im Stil der Level-Schilder (tools/pfad-schilder.ps1), hängt an zwei Seilen */}
          {[0.2, 0.8].map((at) => (
            <View key={at} style={[styles.rope, { left: plaqueW * at - 3, top: -(insets.top + 6), height: insets.top + 6 + plaqueW * 0.05 }]} />
          ))}
          <Image source={require("@/assets/pfad/welt-schild.png")} contentFit="fill" style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
          <View style={styles.plaqueText}>
            <Outlined text={title} style={styles.plaqueTitle} width={2.5} />
            <Outlined text={sub} style={styles.plaqueSub} width={1.5} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#B26E46" },
  sky: { backgroundColor: "#3C9AE0" },
  outline: { position: "absolute", left: 0, right: 0, color: "#3A2210", textShadowColor: "transparent", textAlign: "center" },
  plaqueWrap: { position: "absolute", top: 0, left: 0, right: 0, alignItems: "center" },
  plaqueText: { position: "absolute", left: "7%", right: "7%", top: "8%", height: "84%", alignItems: "center", justifyContent: "center" },
  rope: { position: "absolute", width: 6, borderRadius: 3, backgroundColor: "#C9A36B", borderLeftWidth: 1.5, borderRightWidth: 1.5, borderColor: "#7A5530" },
  plaqueTitle: { color: "#FFF3D6", fontSize: 19, lineHeight: 24, fontWeight: "900", textAlign: "center" },
  plaqueSub: { color: "#FFD98A", fontSize: 13, lineHeight: 17, fontWeight: "800", textAlign: "center" },
});
