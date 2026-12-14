import { Feather } from "@expo/vector-icons";
import { type ComponentProps } from "react";
import { Pressable, type StyleProp, StyleSheet, type ViewStyle } from "react-native";

import { TOUCH_MIN } from "@/constants/theme";

import { press, tapHaptic } from "./press";

/** Icon-Knopf (48×48) im Holz-Look wie Zurück/Aktualisieren (Nutzer, 14.12.). Label ist Pflicht – für Screenreader. */
export function IconButton({
  icon,
  label,
  onPress,
  style,
}: {
  icon: ComponentProps<typeof Feather>["name"];
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        tapHaptic();
        onPress();
      }}
      hitSlop={6}
      style={({ pressed }) => [styles.base, pressed && styles.down, pressed && press.pressed, style]}
    >
      <Feather name={icon} size={22} color="#FFF1D6" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: TOUCH_MIN,
    height: TOUCH_MIN,
    borderRadius: 14,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: "#5A3517",
    backgroundColor: "#A0683A",
    alignItems: "center",
    justifyContent: "center",
  },
  down: { backgroundColor: "#8A5830" },
});
