import { colors, fonts, spacing } from "@/theme";
import { ChevronLeft } from "lucide-react-native";
import { Pressable, StyleSheet, Text } from "react-native";

interface BackLinkProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}

export function BackLink({ label, onPress, disabled = false }: BackLinkProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.link, disabled ? styles.disabled : null]}
    >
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
  disabled: {
    opacity: 0.55,
  },
  label: {
    color: colors.primary,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
});
