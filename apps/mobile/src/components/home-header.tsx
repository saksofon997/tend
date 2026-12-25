import { colors, fonts, spacing } from "@/theme";
import { t } from "@i18n";
import { ChevronRight } from "lucide-react-native";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

const logo = require("../../assets/tend-logo.png");

interface HomeHeaderProps {
  displayName: string;
  suggestion: { name: string } | null;
  allFresh: boolean;
  onOpenSuggestion: () => void;
}

/** Kept short so the first card stays on a small screen; the item detail shows clipped names in full. */
export function HomeHeader({
  displayName,
  suggestion,
  allFresh,
  onOpenSuggestion,
}: HomeHeaderProps) {
  const greeting = t("home.title", { name: displayName });

  return (
    <View style={styles.header}>
      <Image
        accessibilityLabel={t("app.logo")}
        resizeMode="contain"
        source={logo}
        style={styles.logo}
      />
      <Text accessibilityLabel={greeting} numberOfLines={2} style={styles.greeting}>
        {greeting}
      </Text>
      {suggestion ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("home.startWith", { name: suggestion.name })}
          accessibilityHint={t("items.detail.openHint")}
          onPress={onOpenSuggestion}
          style={({ pressed }) => [styles.suggestion, pressed ? styles.suggestionPressed : null]}
        >
          <Text numberOfLines={3} style={styles.suggestionText}>
            {t("home.startWith", { name: suggestion.name })}
          </Text>
          <ChevronRight size={16} strokeWidth={1.5} color={colors.textMuted} />
        </Pressable>
      ) : null}
      {!suggestion && allFresh ? (
        <Text style={styles.allFresh}>{t("home.allFresh.title")}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: spacing.sm,
  },
  logo: {
    height: 24,
    marginBottom: spacing.sm,
    width: 82,
  },
  greeting: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 24,
    lineHeight: 30,
  },
  suggestion: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 44,
  },
  suggestionPressed: {
    opacity: 0.72,
  },
  suggestionText: {
    color: colors.textMuted,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  allFresh: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
  },
});
