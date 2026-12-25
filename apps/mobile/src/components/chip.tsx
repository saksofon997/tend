import { colors, dewSoft, fonts, radius, spacing } from "@/theme";
import { type LucideIcon, X } from "lucide-react-native";
import { Pressable, StyleSheet, Text } from "react-native";

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  Icon?: LucideIcon;
  removeLabel?: string;
}

export function Chip({ label, selected = false, onPress, Icon, removeLabel }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={removeLabel}
      accessibilityState={removeLabel ? undefined : { selected }}
      style={({ pressed }) => [
        styles.chip,
        selected ? styles.chipSelected : null,
        pressed ? styles.chipPressed : null,
      ]}
      onPress={onPress}
    >
      {/* Keyed: Lucide blanks an icon whose color changes in place. */}
      {Icon ? (
        <Icon
          key={selected ? "on" : "off"}
          size={16}
          strokeWidth={1.5}
          color={selected ? colors.primaryPressed : colors.textMuted}
        />
      ) : null}
      <Text style={[styles.label, selected ? styles.labelSelected : null]}>{label}</Text>
      {removeLabel ? <X size={16} strokeWidth={1.5} color={colors.textMuted} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    ...dewSoft,
    alignItems: "center",
    borderColor: colors.borderSubtle,
    borderRadius: radius.chip,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    maxWidth: "100%",
    minHeight: 44,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  chipSelected: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.sage,
  },
  chipPressed: {
    opacity: 0.8,
  },
  label: {
    flexShrink: 1,
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
  },
  labelSelected: {
    color: colors.primaryPressed,
  },
});
