import { colors, fonts, spacing } from "@/theme";
import { ChevronLeft } from "lucide-react-native";
import { Pressable, StyleSheet, Text } from "react-native";

export function BackLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.link}>
      <ChevronLeft size={18} strokeWidth={1.5} color={colors.primary} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    alignItems: "center",
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: spacing.xs,
    marginLeft: -spacing.xs,
    minHeight: 44,
    paddingRight: spacing.sm,
  },
  label: {
    color: colors.primary,
    fontFamily: fonts.bodyMedium,
    flexShrink: 1,
    fontSize: 14,
  },
});
