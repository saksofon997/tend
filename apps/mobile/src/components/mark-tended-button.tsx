import { colors, fonts, radius, spacing } from "@/theme";
import { HandsGivingIcon } from "@components/hands-giving-icon";
import { t } from "@i18n";
import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

interface MarkTendedButtonProps {
  onPress: () => void;
  pending?: boolean;
  fill?: boolean;
  /** For lists, where a filled button on every row would be too loud. */
  quiet?: boolean;
  accessibilityLabel?: string;
}

export function MarkTendedButton({
  onPress,
  pending = false,
  fill = false,
  quiet = false,
  accessibilityLabel,
}: MarkTendedButtonProps) {
  const ink = quiet ? colors.primary : colors.inverse;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ busy: pending, disabled: pending }}
      disabled={pending}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        fill ? styles.fill : null,
        quiet ? styles.quiet : null,
        pressed ? (quiet ? styles.quietPressed : styles.pressed) : null,
      ]}
    >
      {pending ? (
        <ActivityIndicator size="small" color={ink} />
      ) : (
        <HandsGivingIcon size={16} color={ink} />
      )}
      <Text style={[styles.label, { color: ink }]}>
        {t(pending ? "items.markTendedUpdating" : "items.markTended")}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  fill: {
    flex: 1,
  },
  pressed: {
    backgroundColor: colors.primaryPressed,
  },
  quiet: {
    backgroundColor: colors.raised,
    borderColor: colors.sage,
    paddingHorizontal: spacing.lg,
  },
  quietPressed: {
    backgroundColor: colors.primaryMuted,
  },
  label: {
    flexShrink: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
});
