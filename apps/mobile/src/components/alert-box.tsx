import { colors, fonts, radius, spacing } from "@/theme";
import { StyleSheet, Text, View } from "react-native";

export function AlertBox({ message, tone }: { message: string; tone: "error" | "info" }) {
  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      accessibilityRole={tone === "error" ? "alert" : undefined}
      style={[styles.box, tone === "error" ? styles.error : styles.info]}
    >
      <Text style={[styles.text, tone === "error" ? styles.errorText : styles.infoText]}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: radius.md,
    marginBottom: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.md,
  },
  error: {
    backgroundColor: colors.errorBg,
  },
  info: {
    backgroundColor: colors.primaryMuted,
  },
  text: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  errorText: {
    color: colors.error,
  },
  infoText: {
    color: colors.primary,
  },
});
