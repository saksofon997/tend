import { colors, fonts, radius, spacing } from "@/theme";
import { HandsGivingIcon } from "@components/hands-giving-icon";
import { t } from "@i18n";
import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

interface MarkTendedButtonProps {
  onPress: () => void;
  pending?: boolean;
  fill?: boolean;
}

export function MarkTendedButton({
  onPress,
  pending = false,
  fill = false,
}: MarkTendedButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: pending, disabled: pending }}
      disabled={pending}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        fill ? styles.fill : null,
        pressed ? styles.pressed : null,
      ]}
    >
      {pending ? (
        <ActivityIndicator size="small" color={colors.inverse} />
      ) : (
        <HandsGivingIcon size={16} color={colors.inverse} />
      )}
      <Text style={styles.label}>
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
    minHeight: 44,
    paddingHorizontal: spacing.md,
  },
  fill: {
    flex: 1,
  },
  pressed: {
    backgroundColor: colors.primaryPressed,
  },
  label: {
    color: colors.inverse,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
});
