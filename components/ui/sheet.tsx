// Datei: components/ui/sheet.tsx
// Blatt von unten (z. B. „Zufallsgegner · Freund herausfordern“). Tippen auf den
// dunklen Rand oder auf „Schließen“ macht es zu; Android-Zurück ebenfalls.
// Holz-Look wie der Rest des Spiels (Nutzer, 14.12.): Pergament (#F5E7C6) in einem runden Holzrahmen (#A66A3E) mit
// heller Kante innen, oben ein kleiner Griffbalken aus Holz; Überschrift in Fredoka.

import { type ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Radius, Spacing } from "@/constants/theme";
import { useAppTheme, useI18n } from "@/providers/app-settings";

import { AppText } from "./app-text";

const PARCHMENT = "#F5E7C6";
const WOOD = "#A66A3E";
const WOOD_DARK = "#7A4A26";
const INK = "#4A2B14";

export function Sheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {/* Mit Eingabefeld: die Tastatur schiebt das Blatt nach oben, statt es zu verdecken */}
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.avoid}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("common.close")}
        style={[styles.backdrop, { backgroundColor: colors.overlay }]}
        onPress={onClose}
      />
      <View
        style={[styles.sheet, { paddingBottom: insets.bottom + Spacing.md }]}
      >
        {/* helle Kante innen am Holzrahmen */}
        <View pointerEvents="none" style={styles.innerEdge} />
        {/* Griffbalken aus Holz */}
        <View style={styles.grip}>
          <View style={styles.gripShine} />
        </View>
        <AppText variant="heading" accessibilityRole="header" style={styles.title}>
          {title}
        </AppText>
        <View style={styles.body}>{children}</View>
      </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  avoid: { flex: 1 },
  backdrop: { flex: 1 },
  sheet: {
    borderTopLeftRadius: Radius.xxl,
    borderTopRightRadius: Radius.xxl,
    paddingHorizontal: Spacing.md + 4,
    paddingTop: Spacing.sm,
    gap: Spacing.sm,
    backgroundColor: PARCHMENT,
    borderWidth: 5,
    borderBottomWidth: 0,
    borderColor: WOOD,
  },
  innerEdge: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderTopLeftRadius: Radius.xxl - 5,
    borderTopRightRadius: Radius.xxl - 5,
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: "rgba(255,248,230,0.9)",
  },
  grip: {
    alignSelf: "center",
    width: 64,
    height: 11,
    borderRadius: 6,
    marginBottom: Spacing.sm,
    backgroundColor: WOOD,
    borderWidth: 1.5,
    borderColor: WOOD_DARK,
    overflow: "hidden",
  },
  gripShine: { height: 3, marginHorizontal: 6, marginTop: 1, borderRadius: 2, backgroundColor: "rgba(255,214,160,0.6)" },
  title: { fontFamily: "Fredoka_700Bold", color: INK },
  body: { gap: Spacing.sm },
});
