import { colors, fonts, spacing, thoughtRadius } from "@/theme";
import type { ItemResponse } from "@/types";
import { SharedWithBadge, TypeBadge } from "@components/badges";
import { LifeAreaTile } from "@components/life-area-icon";
import { SwipeToTend } from "@components/swipe-to-tend";
import { t } from "@i18n";
import { formatRelativeFromDays, formatRelativeShort } from "@utils/relativeTime";
import { formatRhythm } from "@utils/rhythm";
import { Clock3, Repeat } from "lucide-react-native";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";

interface ItemCardProps {
  item: ItemResponse;
  onOpen: () => void;
  /** Resolves to whether it saved. */
  onTend: () => Promise<boolean>;
  /** 1 shows the sage wash on newly added care, 0 is plain paper. */
  highlight?: Animated.Value;
}

export function ItemCard({ item, onOpen, onTend, highlight }: ItemCardProps) {
  const mustAttention = item.type === "must" && item.status === "needs_attention";
  const spoken = [
    item.name,
    t(item.type === "must" ? "type.must" : "type.want"),
    formatRelativeFromDays(item.daysSinceLastTended),
    formatRhythm(item.rhythmDays),
    ...(item.sharedWith ? [t("items.sharedWith", { name: item.sharedWith.displayName })] : []),
  ].join(". ");

  return (
    <SwipeToTend onTend={onTend}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={spoken}
        accessibilityHint={t("items.detail.openHint")}
        accessibilityActions={[{ name: "tend", label: t("items.markTended") }]}
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === "tend") {
            void onTend();
          }
        }}
        onPress={onOpen}
        style={[styles.card, mustAttention ? styles.mustAttention : null]}
      >
        {highlight ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.highlight,
              { opacity: highlight.interpolate({ inputRange: [0, 1], outputRange: [0, 0.22] }) },
            ]}
          />
        ) : null}
        <LifeAreaTile area={item.lifeArea} status={item.status} raised={mustAttention} />
        <View style={styles.text}>
          <Text style={styles.name}>{item.name}</Text>
          <View style={styles.meta}>
            <TypeBadge type={item.type} raised={mustAttention} />
            <View style={styles.metaItem}>
              <Clock3 size={14} strokeWidth={1.5} color={colors.textMuted} />
              <Text style={styles.metaText}>{formatRelativeShort(item.daysSinceLastTended)}</Text>
            </View>
            <View style={styles.metaItem}>
              <Repeat size={14} strokeWidth={1.5} color={colors.textMuted} />
              <Text style={styles.metaText}>{formatRhythm(item.rhythmDays)}</Text>
            </View>
            {item.sharedWith ? <SharedWithBadge displayName={item.sharedWith.displayName} /> : null}
          </View>
        </View>
      </Pressable>
    </SwipeToTend>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.lg,
    ...thoughtRadius,
  },
  highlight: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.sage,
    ...thoughtRadius,
  },
  mustAttention: {
    backgroundColor: colors.mustBg,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 18,
    lineHeight: 24,
  },
  meta: {
    columnGap: 10,
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    marginTop: 6,
    rowGap: 6,
  },
  metaItem: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4,
  },
  metaText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
  },
});
