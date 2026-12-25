import { colors, fonts, spacing, thoughtRadius } from "@/theme";
import { AlertBox, type AlertTone } from "@components/alert-box";
import { ChevronRight, type LucideIcon } from "lucide-react-native";
import { Children, type ReactNode, type Ref } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.groupTitle}>
        {title}
      </Text>
      <View style={styles.card}>
        {Children.toArray(children).map((child, index) => (
          <View key={(child as { key: string }).key} style={index > 0 ? styles.divided : null}>
            {child}
          </View>
        ))}
      </View>
    </View>
  );
}

export interface SettingsFeedback {
  message: string;
  tone: AlertTone;
}

interface SettingsRowProps {
  label: string;
  onPress: () => void;
  Icon: LucideIcon;
  value?: string;
  feedback?: SettingsFeedback | null;
  /** Off for rows that act in place instead of opening a page. */
  opensPage?: boolean;
  ref?: Ref<View>;
}

export function SettingsRow({
  label,
  onPress,
  Icon,
  value,
  feedback,
  opensPage = true,
  ref,
}: SettingsRowProps) {
  return (
    <>
      <Pressable
        ref={ref}
        accessibilityRole="button"
        accessibilityLabel={value ? `${label}, ${value}` : label}
        onPress={onPress}
        style={({ pressed }) => [styles.row, pressed ? styles.rowPressed : null]}
      >
        <Icon size={20} strokeWidth={1.5} color={colors.textMuted} />
        <View style={styles.rowText}>
          <Text style={styles.label}>{label}</Text>
          {value ? <Text style={styles.value}>{value}</Text> : null}
        </View>
        {opensPage ? <ChevronRight size={18} strokeWidth={1.5} color={colors.textMuted} /> : null}
      </Pressable>
      {feedback ? (
        <View style={styles.feedback}>
          <AlertBox message={feedback.message} tone={feedback.tone} />
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  group: {
    marginBottom: spacing.xxl,
  },
  groupTitle: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 26,
    marginBottom: spacing.sm,
  },
  card: {
    ...thoughtRadius,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    overflow: "hidden",
  },
  divided: {
    borderTopColor: colors.borderSubtle,
    borderTopWidth: 1,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  rowPressed: {
    backgroundColor: colors.subtle,
  },
  // Wraps so an enlarged value drops under its label instead of being cut off.
  rowText: {
    alignItems: "baseline",
    columnGap: spacing.md,
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  label: {
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 16,
    lineHeight: 22,
  },
  value: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  feedback: {
    paddingHorizontal: spacing.lg,
  },
});
