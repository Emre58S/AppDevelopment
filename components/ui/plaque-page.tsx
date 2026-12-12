// Datei: components/ui/plaque-page.tsx — Seite im neuen Look: Wiese (leicht aufgehellt), Zurück-Knopf, Holzschild.

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Outlined } from "@/components/ui/outlined-text";
import { press, tapHaptic } from "@/components/ui/press";
import { useI18n } from "@/providers/app-settings";
import { sfx } from "@/utils/sfx";

export function PlaquePage({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useI18n();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <Image source={require("@/assets/book/hintergrund.png")} contentFit="cover" style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
      {/* Heller Schleier: der Hintergrund tritt zurück, der Inhalt wirkt ruhiger */}
      <View style={[StyleSheet.absoluteFill, styles.veil]} />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <View accessible accessibilityRole="header" accessibilityLabel={title} style={styles.plaque}>
            <Image source={require("@/assets/pfad/sign-plaque.png")} contentFit="fill" style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
            <View style={styles.plaqueText}>
              <Outlined text={title} style={styles.title} width={2} />
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("common.back")}
            hitSlop={10}
            onPress={() => {
              sfx("tap");
              tapHaptic();
              if (router.canGoBack()) router.back();
              else router.replace("/");
            }}
            style={({ pressed }) => [styles.back, pressed && press.pressed]}
          >
            <MaterialCommunityIcons name="chevron-left" size={30} color="#33303F" />
          </Pressable>
        </View>
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#8CCBEF" },
  veil: { backgroundColor: "rgba(236,246,255,0.42)" },
  content: { paddingHorizontal: 16, gap: 12 },
  head: { alignItems: "center", justifyContent: "center", minHeight: 82 },
  plaque: { width: 250, height: 82 },
  plaqueText: { position: "absolute", left: "7%", right: "7%", top: "30%", height: "60%", alignItems: "center", justifyContent: "center" },
  title: { color: "#FFF3D6", fontSize: 21, lineHeight: 27, fontWeight: "900", textAlign: "center" },
  back: { position: "absolute", left: 0, top: 18, width: 44, height: 44, borderRadius: 22, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", boxShadow: "0px 3px 8px rgba(20,40,80,0.22)" },
});
