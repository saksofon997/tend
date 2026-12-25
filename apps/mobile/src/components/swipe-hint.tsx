import { colors, fonts, spacing } from "@/theme";
import { t } from "@i18n";
import { MoveHorizontal } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

export function SwipeHint() {
  return (
    <View style={styles.hint}>
      <MoveHorizontal size={16} strokeWidth={1.5} color={colors.textMuted} />
      <Text style={styles.text}>{t("home.swipeHint")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  text: {
    color: colors.textMuted,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
});
