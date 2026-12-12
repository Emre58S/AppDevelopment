// Datei: app/online.tsx — Bereich „Online“ (Mehrspieler)
//
// Ein Bildschirm mit drei Reitern statt einer langen Kartenliste:
//  · Duell     – Zeit-Sprint (R4a), Survival (R4b), Parcours des Tages (R4c) und das
//                Ghost-Rennen gegen den Besten von heute
//  · Freunde   – eigener Code, Freunde, „Code eingeben“ (Freundes-Code oder
//                Herausforderung in einem Feld), offene Herausforderungen (R4e)
//  · Rangliste – je Modus (R4f)
// „Zu zweit an einem Handy“ gibt es nicht mehr (Nutzer, 4.11.).

import { router, useFocusEffect } from "expo-router";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Avatar } from "@/components/areas/people";
import { Button } from "@/components/ui/button";
import { cardEdge } from "@/components/ui/chunky";
import { ModeRow } from "@/components/areas/mode-cards";
import {
  AreaCard,
  areaRowStyle,
  CompactCard,
  DailyCard,
  ONLINE_ICONS,
  OnlineHeader,
  OnlinePanel,
  OnlineScene,
  OptionRow,
  RuleRow,
} from "@/components/online/online-look";
import { GHOST_ITEMS, parseRun } from "@/game/ghost";
import { NEW_ONLINE_LOOK } from "@/game/juice";
import { HubScreen } from "@/components/ui/hub";
import { press, tapHaptic } from "@/components/ui/press";
import { Segmented } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { AREAS } from "@/constants/areas";
import { Radius, Spacing } from "@/constants/theme";
import { dailyParcoursId } from "@/game/parcours";
import { PARCOURS } from "@/game/trick-levels";
import { useAppTheme, useI18n } from "@/providers/app-settings";
import { type Friend, fetchFriends, fetchOpenChallenges, getPlayer, leaderboardReady, setPlayerName } from "@/utils/leaderboard";
import { parseSprint } from "@/game/sprint";
import { getGhostBest, getParcoursBest, getSprintBest, getSurvivalBest, todayKey } from "@/utils/storage";

import { FriendsPanel } from "./freunde";
import { RankingPanel } from "./rangliste";

/** Parcours des Tages zu einem Tag (für alle gleich). */
function parcoursOfDay(day: string) {
  const id = dailyParcoursId(day, PARCOURS.map((p) => p.id));
  return PARCOURS.find((p) => p.id === id) ?? PARCOURS[0];
}

type Tab = "duel" | "friends" | "rank";
/** Modi, die man gegen einen Zufallsgegner oder einen Freund spielen kann. */
type Versus = "sprint" | "survival" | "parcours" | "ghost";

/** Rahmen des Bereichs: neuer Look (Wiese, Holzschild) oder der bisherige Hub. */
function Frame({ title, subtitle, tab, children }: { title: string; subtitle: string; tab: string; children: ReactNode }) {
  return NEW_ONLINE_LOOK ? (
    <OnlineScene scrollKey={tab} area="online">
      {children}
    </OnlineScene>
  ) : (
    <HubScreen title={title} subtitle={subtitle} emoji="🌍" area={AREAS.online} scrollKey={tab}>
      {children}
    </HubScreen>
  );
}

export default function OnlineScreen() {
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const [tab, setTab] = useState<Tab>("duel");
  /** Gewählter Modus – öffnet das Blatt „Zufallsgegner · Freund herausfordern“. */
  const [picked, setPicked] = useState<Versus | null>(null);
  /** Zuletzt gewählter Modus – bleibt für Titel und Anzeige, solange das Blatt hinausgleitet. */
  const [lastMode, setLastMode] = useState<Versus>("sprint");
  const openSheet = (mode: Versus) => {
    setLastMode(mode);
    setPicked(mode);
  };
  /** null: lädt noch · "error": nicht ladbar (kein Netz) – etwas anderes als „keine Freunde“. */
  const [friends, setFriends] = useState<Friend[] | "error" | null>(null);
  const [tries, setTries] = useState(0);
  // Freunde bei jedem Öffnen des Blatts frisch laden (man kann dazwischen welche hinzugefügt haben)
  useEffect(() => {
    if (!picked || !leaderboardReady) return;
    let active = true;
    fetchFriends()
      .then((list) => active && setFriends(list))
      .catch(() => active && setFriends("error"));
    return () => {
      active = false;
    };
  }, [picked, tries]);
  // Sperre gegen Doppeltippen (das Blatt gleitet noch hinaus, sonst zwei Runden übereinander)
  const lockUntil = useRef(0);
  // Parcours des Tages: Tag beim Öffnen und bei jeder Rückkehr neu (über Mitternacht offen → neuer Parcours)
  const [day, setDay] = useState(todayKey);
  const today = parcoursOfDay(day);
  const [parcoursBest, setParcoursBest] = useState(0);
  /** Wie lange der heutige Parcours noch gilt (bis Mitternacht), mindestens 1 Stunde. */
  const [hoursLeft, setHoursLeft] = useState(24);
  /** Richtige Treffer im besten Lauf von heute (null = heute noch nicht gespielt). */
  const [sprintToday, setSprintToday] = useState<number | null>(null);
  const [survivalToday, setSurvivalToday] = useState<number | null>(null);
  /** 10er-Rennen: richtige im besten Lauf von heute. */
  const [ghostToday, setGhostToday] = useState<number | null>(null);
  /** Spitzname für die Pille in der Kopfleiste. */
  const [playerName, setPlayerNameState] = useState<string | null>(null);
  const [nameOpen, setNameOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [nameInvalid, setNameInvalid] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  /** Offene Duelle (Freunde waren heute besser) → roter Punkt an „Freunde“. */
  const [openDuels, setOpenDuels] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const now = todayKey();
      setDay(now);
      setHoursLeft(Math.max(1, Math.ceil((new Date().setHours(24, 0, 0, 0) - Date.now()) / 3_600_000)));
      getParcoursBest()
        .then((best) => active && setParcoursBest(best[parcoursOfDay(now).id] ?? 0))
        .catch(() => undefined);
      getSprintBest()
        .then((raw) => active && setSprintToday(parseSprint(raw, now)?.correct ?? null))
        .catch(() => undefined);
      getSurvivalBest()
        .then((raw) => active && setSurvivalToday(parseSprint(raw, now)?.correct ?? null))
        .catch(() => undefined);
      getGhostBest()
        .then((raw) => active && setGhostToday(parseRun(raw, now)?.correct ?? null))
        .catch(() => undefined);
      getPlayer()
        .then((p) => active && setPlayerNameState(p.name))
        .catch(() => undefined);
      if (leaderboardReady)
        fetchOpenChallenges()
          .then((list) => active && setOpenDuels(list.length))
          .catch(() => undefined);
      return () => {
        active = false;
      };
    }, []),
  );

  /** Parcours des Tages hat eine feste Stufe, die anderen Modi nicht. */
  const startParams = (mode: Versus, friend?: string) => ({
    mode,
    ...(mode === "parcours" ? { level: String(today.id) } : {}),
    ...(friend ? { friend } : {}),
  });
  const start = (mode: Versus, friend?: string) => {
    if (Date.now() < lockUntil.current) return;
    lockUntil.current = Date.now() + 900;
    setPicked(null);
    router.push({ pathname: "/runde", params: startParams(mode, friend) });
  };
  const pickedTitle =
    lastMode === "sprint"
      ? t("sprint.title")
      : lastMode === "survival"
        ? t("survival.title")
        : lastMode === "ghost"
          ? t("home.ghostShort")
          : t("hub.parcours.title");
  /** Wer ist der Gegner? Steht im Blatt, damit man es vor dem Start weiß. */
  const versus = {
    sprint: t("duel.vs.sprint"),
    survival: t("duel.vs.survival"),
    parcours: t("duel.vs.parcours"),
    ghost: t("duel.vs.ghost"),
  }[lastMode];
  const randomTitle = lastMode === "ghost" ? t("duel.ghostTitle") : t("duel.random");
  const randomDesc = lastMode === "ghost" ? t("duel.randomGhost") : t("duel.randomDesc");
  const best = (n: number | null) => (n == null ? "–" : String(n));
  const saveName = async () => {
    const saved = await setPlayerName(nameDraft);
    if (!saved) {
      setNameInvalid(true);
      return;
    }
    setPlayerNameState(saved);
    setNameOpen(false);
  };
  /** Symbol je Modus (Startblatt). */
  const modeIcon = { sprint: ONLINE_ICONS.uhr, survival: ONLINE_ICONS.schild, parcours: ONLINE_ICONS.ziel, ghost: ONLINE_ICONS.geist }[lastMode];
  const todayText = (n: number | null) => (n === null ? t("online.todayNone") : t("online.today", { n }));
  const headerTitle = (tab === "duel" ? t("hub.online.title") : tab === "friends" ? t("friends.title") : t("home.rank")).toUpperCase();
  // Bisheriger Look: Zeilen wie im übrigen Hub
  const Row = ModeRow;
  const tabOptions: { value: Tab; label: string }[] = [
    { value: "duel", label: `⚔️ ${t("online.tab.duel")}` },
    { value: "friends", label: `👥 ${t("friends.title")}` },
    { value: "rank", label: `🏆 ${t("home.rank")}` },
  ];

  return (
    <Frame title={t("hub.online.title")} subtitle={t("hub.online.subtitle")} tab={tab}>
      {NEW_ONLINE_LOOK ? (
        <OnlineHeader
          title={headerTitle}
          onBack={() => (tab === "duel" ? router.dismissTo("/start") : setTab("duel"))}
          backLabel={tab === "duel" ? t("home.start") : t("common.back")}
          name={playerName}
          nameLabel={t("online.nameEdit")}
          onName={() => {
            setNameDraft(playerName ?? "");
            setNameInvalid(false);
            setNameOpen(true);
          }}
          onInfo={() => setInfoOpen(true)}
          infoLabel={t("online.info")}
        />
      ) : (
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        color={AREAS.online.fill}
        onColor={AREAS.online.on}
        options={tabOptions}
      />
      )}

      {NEW_ONLINE_LOOK && tab === "duel" && (
        <>
          <DailyCard
            title={t("hub.parcours.title")}
            task={t(today.task)}
            left={t("online.tag.left", { h: hoursLeft })}
            best={parcoursBest > 0 ? t("online.bestPoints", { n: parcoursBest }) : t("online.bestNone")}
            playLabel={t("online.play")}
            friendLabel={t("online.pickFriend")}
            onPlay={() => start("parcours")}
            onFriend={() => openSheet("parcours")}
          />
          <CompactCard
            icon={ONLINE_ICONS.uhr}
            title={t("sprint.title")}
            stand={todayText(sprintToday)}
            a11y={`${t("sprint.title")}. ${t("online.tag.sprint")}. ${todayText(sprintToday)}`}
            onPress={() => openSheet("sprint")}
          />
          <CompactCard
            icon={ONLINE_ICONS.schild}
            title={t("survival.title")}
            stand={todayText(survivalToday)}
            a11y={`${t("survival.title")}. ${t("online.tag.survival")}. ${todayText(survivalToday)}`}
            onPress={() => openSheet("survival")}
          />
          <CompactCard
            icon={ONLINE_ICONS.geist}
            title={t("home.ghostShort")}
            stand={ghostToday === null ? t("online.bestNone") : t("online.bestOf", { n: ghostToday, total: GHOST_ITEMS })}
            a11y={`${t("home.ghostShort")}. ${t("online.ghostShort")}`}
            onPress={() => openSheet("ghost")}
          />
          <View style={areaRowStyle}>
            <AreaCard
              icon={ONLINE_ICONS.freunde}
              title={t("friends.title")}
              dot={openDuels > 0}
              a11y={openDuels > 0 ? `${t("friends.title")}, ${t("online.openDuels", { n: openDuels })}` : t("friends.title")}
              onPress={() => setTab("friends")}
            />
            <AreaCard icon={ONLINE_ICONS.pokal} title={t("home.rank")} a11y={t("home.rank")} onPress={() => setTab("rank")} />
          </View>
        </>
      )}

      {!NEW_ONLINE_LOOK && tab === "duel" && (
        <>
          {/* Vier gleiche Zeilen: Farbe nur im Symbol, der Stand von heute rechts */}
          <Row
            index={0}
            emphasize
            emoji="🎯"
            accent="#7C4BD8"
            title={t("hub.parcours.title")}
            desc={t(today.task)}
            stand={
              parcoursBest > 0
                ? `${t("parcours.best", { n: parcoursBest })} · ${t("online.tag.left", { h: hoursLeft })}`
                : t("online.tag.left", { h: hoursLeft })
            }
            onPress={() => openSheet("parcours")}
          />
          <Row
            index={1}
            emoji="⏱️"
            accent="#1E8A57"
            title={t("sprint.title")}
            desc={t("online.tag.sprint")}
            stand={sprintToday === null ? null : t("online.today", { n: sprintToday })}
            onPress={() => openSheet("sprint")}
          />
          <Row
            index={2}
            emoji="🛡️"
            accent="#C9433A"
            title={t("survival.title")}
            desc={t("online.tag.survival")}
            stand={survivalToday === null ? null : t("online.today", { n: survivalToday })}
            onPress={() => openSheet("survival")}
          />
          <Row
            index={3}
            emoji="👻"
            accent="#2C70C4"
            title={t("home.ghostShort")}
            desc={t("online.ghostShort")}
            onPress={() => openSheet("ghost")}
          />
        </>
      )}

      {tab === "friends" && (NEW_ONLINE_LOOK ? <OnlinePanel><FriendsPanel /></OnlinePanel> : <FriendsPanel />)}

      {tab === "rank" && (NEW_ONLINE_LOOK ? <OnlinePanel><RankingPanel /></OnlinePanel> : <RankingPanel />)}

      <Sheet visible={picked !== null} title={pickedTitle} onClose={() => setPicked(null)}>
        <AppText variant="caption" tone="textSecondary">
          {versus}
        </AppText>
        {NEW_ONLINE_LOOK ? (
          <OptionRow icon={modeIcon} title={randomTitle} desc={randomDesc} onPress={() => picked && start(picked)} />
        ) : (
          <ModeRow
            emphasize
            emoji="🌍"
            accent="#1E8A57"
            title={randomTitle}
            desc={randomDesc}
            onPress={() => picked && start(picked)}
          />
        )}
        <AppText variant="overline" tone="textSecondary" style={styles.group} accessibilityRole="header">
          {(NEW_ONLINE_LOOK ? t("duel.friend") : `👥 ${t("duel.friend")}`).toUpperCase()}
        </AppText>
        {lastMode === "ghost" ? (
          // Ghost-Rennen gegen einen Freund geht per Code (Lauf teilen, Freund gibt ihn ein)
          <>
            <AppText tone="textSecondary">{t("duel.ghostFriendInfo")}</AppText>
            <Button
              title={t("duel.toFriends")}
              icon="users"
              variant="secondary"
              onPress={() => {
                setPicked(null);
                setTab("friends");
              }}
            />
          </>
        ) : !leaderboardReady ? (
          <AppText tone="textSecondary">{t("friends.offline")}</AppText>
        ) : friends === null ? (
          <ActivityIndicator color={colors.primary} />
        ) : friends === "error" ? (
          <>
            <AppText tone="textSecondary">{t("rank.error")}</AppText>
            <Button
              title={t("common.retry")}
              icon="refresh-cw"
              variant="secondary"
              onPress={() => {
                setFriends(null);
                setTries((n) => n + 1);
              }}
            />
          </>
        ) : friends.length === 0 ? (
          <>
            <AppText tone="textSecondary">{t("duel.noFriends")}</AppText>
            <Button
              title={t("duel.toFriends")}
              icon="users"
              variant="secondary"
              onPress={() => {
                setPicked(null);
                setTab("friends");
              }}
            />
          </>
        ) : (
          <ScrollView style={styles.friendList} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.friendCards}>
            {friends.map((f) => (
              <Pressable
                key={f.code}
                accessibilityRole="button"
                accessibilityLabel={t("friends.challenge", { name: f.name })}
                onPress={() => {
                  tapHaptic();
                  if (picked) start(picked, f.code);
                }}
                style={({ pressed }) => [
                  styles.friendRow,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  cardEdge(colors.border),
                  pressed && press.pressedLarge,
                ]}
              >
                <Avatar name={f.name} size={40} />
                <View style={styles.friendName}>
                  <AppText variant="label" numberOfLines={1}>
                    {f.name}
                  </AppText>
                  {lastMode !== "parcours" && (
                    <AppText variant="caption" tone="textSecondary">
                      {lastMode === "sprint" ? `⏱️ ${best(f.sprint)}` : `🛡️ ${best(f.survival)}`}
                    </AppText>
                  )}
                </View>
                <View style={[styles.go, { backgroundColor: colors.primary }]}>
                  <AppText variant="label" tone="onPrimary">
                    ▶
                  </AppText>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </Sheet>

      <Sheet visible={nameOpen} title={t("online.nameEdit")} onClose={() => setNameOpen(false)}>
        <TextInput
          value={nameDraft}
          onChangeText={(v) => {
            setNameDraft(v);
            setNameInvalid(false);
          }}
          maxLength={16}
          autoFocus
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={saveName}
          placeholder={t("rank.namePlaceholder")}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={t("rank.you")}
          style={[styles.input, { color: colors.text, borderColor: nameInvalid ? colors.warning : colors.border }]}
        />
        <AppText variant="caption" tone={nameInvalid ? "warning" : "textSecondary"}>
          {t("rank.nameInvalid")}
        </AppText>
        <Button title={t("rank.save")} onPress={saveName} />
      </Sheet>

      <Sheet visible={infoOpen} title={t("online.info")} onClose={() => setInfoOpen(false)}>
        <AppText>{t("online.infoDaily")}</AppText>
        <RuleRow points="1" text={t("online.infoHit")} />
        <RuleRow points="3" text={t("online.infoTrick")} />
        <RuleRow points="+1" text={t("online.infoClean")} />
        <AppText>{t("online.infoGhost")}</AppText>
      </Sheet>
    </Frame>
  );
}

const styles = StyleSheet.create({
  // Überschrift einer Gruppe: wenige, klare Abschnitte statt vieler gleicher Karten
  group: { marginTop: Spacing.sm },
  row: { flexDirection: "row", gap: Spacing.md },
  friendList: { maxHeight: 300 },
  friendCards: { gap: Spacing.sm, paddingBottom: Spacing.xs },
  friendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    minHeight: 60,
    padding: Spacing.sm,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  go: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  flex: { flex: 1 },
  friendName: { flex: 1 },
  input: { minHeight: 48, borderWidth: 2, borderRadius: Radius.md, paddingHorizontal: Spacing.md, fontSize: 17 },
});
