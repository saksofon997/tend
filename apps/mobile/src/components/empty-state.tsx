import { colors, fonts, radius, spacing } from "@/theme";
import { PrimaryButton } from "@components/primary-button";
import { SlidersHorizontal } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

interface EmptyStateProps {
  title: string;
  body: string;
  action?: { label: string; onPress: () => void };
}

export function EmptyState({ title, body, action }: EmptyStateProps) {
  return (
    <View style={styles.emptyState}>
      <SlidersHorizontal size={22} color={colors.primary} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      {action ? (
        <View style={styles.action}>
          <PrimaryButton label={action.label} onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyState: {
    alignItems: "flex-start",
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.xl,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.bodySemibold,
    fontSize: 18,
  },
  body: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
  },
  action: {
    alignSelf: "stretch",
    marginTop: spacing.sm,
  },
});
