import { colors, fonts, spacing } from "@/theme";
import { BackLink } from "@components/back-link";
import { t } from "@i18n";
import { StyleSheet, Text, View } from "react-native";

interface OnboardingHeaderProps {
  stepNumber: number;
  onBack?: () => void;
  backDisabled?: boolean;
}

export function OnboardingHeader({ stepNumber, onBack, backDisabled }: OnboardingHeaderProps) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <BackLink label={t("onboarding.back")} disabled={backDisabled} onPress={onBack} />
      ) : null}
      <Text style={styles.stepLabel}>{t("onboarding.step", { step: stepNumber })}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: spacing.md,
    marginBottom: spacing.sm,
    minHeight: 44,
  },
  stepLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    marginLeft: "auto",
  },
});
