import { colors, fonts, radius, spacing } from "@/theme";
import type { LucideIcon } from "lucide-react-native";
import type { Ref } from "react";
import { Pressable, StyleSheet, Text, type View } from "react-native";

interface SecondaryButtonProps {
  label: string;
  onPress: () => void;
  Icon?: LucideIcon;
  accessibilityLabel?: string;
  disabled?: boolean;
  expanded?: boolean;
  ref?: Ref<View>;
}

export function SecondaryButton({
  label,
  onPress,
  Icon,
  accessibilityLabel = label,
  disabled = false,
  expanded,
  ref,
}: SecondaryButtonProps) {
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, expanded }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        pressed ? styles.pressed : null,
        disabled ? styles.disabled : null,
      ]}
    >
      {Icon ? <Icon size={16} strokeWidth={1.5} color={colors.text} /> : null}
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: colors.muted,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  pressed: {
    backgroundColor: colors.subtle,
  },
  disabled: {
    opacity: 0.55,
  },
  label: {
    color: colors.text,
    flexShrink: 1,
    textAlign: "center",
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
});
