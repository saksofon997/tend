import { colors, fonts, spacing, thoughtRadius } from "@/theme";
import type { ItemResponse } from "@/types";
import { statusLabel } from "@components/badges";
import { LifeAreaTile } from "@components/life-area-icon";
import { MarkTendedButton } from "@components/mark-tended-button";
import { SwipeToTend } from "@components/swipe-to-tend";
import { t } from "@i18n";
import { formatRelativeFromDays } from "@utils/relativeTime";
import { formatRhythm } from "@utils/rhythm";
import { CircleDot, Heart, Users } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

interface ItemCardProps {
  item: ItemResponse;
  /** A tend for this item is being saved. */
  pending: boolean;
  onOpen: () => void;
  /** Resolves to whether it saved. */
  onTend: () => Promise<boolean>;
}

export function ItemCard({ item, pending, onOpen, onTend }: ItemCardProps) {
  const mustAttention = item.type === "must" && item.status === "needs_attention";
  const type = t(item.type === "must" ? "type.must" : "type.want");
  const TypeIcon = item.type === "must" ? CircleDot : Heart;
  const lastTended = formatRelativeFromDays(item.daysSinceLastTended);
  const rhythm = formatRhythm(item.rhythmDays);
  const sharedWith = item.sharedWith
    ? t("items.sharedWith", { name: item.sharedWith.displayName })
    : null;
  const spoken = [item.name, statusLabel(item.status), lastTended, rhythm, type, sharedWith]
    .filter(Boolean)
    .join(". ");

  return (
    <SwipeToTend onTend={onTend}>
      <View style={[styles.card, mustAttention ? styles.mustAttention : null]}>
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
          style={({ pressed }) => [styles.detail, pressed ? styles.detailPressed : null]}
        >
          <LifeAreaTile area={item.lifeArea} status={item.status} raised={mustAttention} />
          <View style={styles.text}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.lastTended}>{lastTended}</Text>
            <Text style={styles.rhythm}>{rhythm}</Text>
            <View style={styles.quiet}>
              <View style={styles.quietItem}>
                <TypeIcon size={12} strokeWidth={2} color={colors.textMuted} />
                <Text style={styles.quietText}>{type}</Text>
              </View>
              {sharedWith ? (
                <View style={styles.quietItem}>
                  <Users size={12} strokeWidth={2} color={colors.textMuted} />
                  <Text style={styles.quietText}>{sharedWith}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </Pressable>
        <View style={styles.action}>
          <MarkTendedButton
            quiet
            pending={pending}
            accessibilityLabel={t(pending ? "items.markTendedUpdating" : "items.markTendedNamed", {
              name: item.name,
            })}
            onPress={() => void onTend()}
          />
        </View>
      </View>
    </SwipeToTend>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.lg,
    ...thoughtRadius,
  },
  mustAttention: {
    backgroundColor: colors.mustBg,
  },
  detail: {
    flexDirection: "row",
    gap: spacing.md,
  },
  detailPressed: {
    opacity: 0.6,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 26,
    marginBottom: spacing.xs,
  },
  lastTended: {
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  rhythm: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
  },
  quiet: {
    columnGap: spacing.md,
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: spacing.sm,
    rowGap: spacing.xs,
  },
  quietItem: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs,
    maxWidth: "100%",
  },
  quietText: {
    color: colors.textMuted,
    flexShrink: 1,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 16,
  },
  action: {
    alignItems: "flex-end",
  },
});
