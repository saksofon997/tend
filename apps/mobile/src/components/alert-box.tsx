import { colors, fonts, radius, spacing } from "@/theme";
import { StyleSheet, Text, View } from "react-native";

export type AlertTone = "error" | "info";

export function AlertBox({ message, tone }: { message: string; tone: AlertTone }) {
  return (
    <View style={[styles.box, tone === "error" ? styles.boxError : styles.boxInfo]}>
      <Text style={[styles.text, tone === "error" ? styles.textError : styles.textInfo]}>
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
  boxError: {
    backgroundColor: colors.errorBg,
  },
  boxInfo: {
    backgroundColor: colors.primaryMuted,
  },
  text: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  textError: {
    color: colors.error,
  },
  textInfo: {
    color: colors.primary,
  },
});
