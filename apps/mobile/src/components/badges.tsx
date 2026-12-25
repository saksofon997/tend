import { colors, fonts, radius, spacing } from "@/theme";
import { t } from "@i18n";
import type { TendItemType, TendStatus } from "@tend/domain";
import { CircleDot, Heart, Users } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

const STATUS_BADGE = {
  fresh: { labelKey: "status.fresh", backgroundColor: colors.freshBg, color: colors.fresh },
  getting_stale: {
    labelKey: "status.gettingStale",
    backgroundColor: colors.staleBg,
    color: colors.stale,
  },
  needs_attention: {
    labelKey: "status.needsAttention",
    backgroundColor: colors.attentionBg,
    color: colors.attention,
  },
} as const;

export function statusLabel(status: TendStatus): string {
  return t(STATUS_BADGE[status].labelKey);
}

export function StatusBadge({ status, raised }: { status: TendStatus; raised?: boolean }) {
  const { labelKey, backgroundColor, color } = STATUS_BADGE[status];

  return (
    <View style={[styles.badge, { backgroundColor: raised ? colors.raised : backgroundColor }]}>
      <Text style={[styles.label, { color }]}>{t(labelKey)}</Text>
    </View>
  );
}

export function TypeBadge({ type, raised }: { type: TendItemType; raised?: boolean }) {
  const must = type === "must";
  const Icon = must ? CircleDot : Heart;
  const color = must ? colors.must : colors.want;
  const backgroundColor = must ? colors.mustBg : colors.wantBg;

  return (
    <View style={[styles.badge, { backgroundColor: raised ? colors.raised : backgroundColor }]}>
      <Icon size={12} strokeWidth={2} color={color} />
      <Text style={[styles.label, { color }]}>{t(must ? "type.must" : "type.want")}</Text>
    </View>
  );
}

export function SharedWithBadge({ displayName }: { displayName: string }) {
  return (
    <View style={[styles.badge, styles.shared]}>
      <Users size={12} strokeWidth={2} color={colors.shared} />
      <Text numberOfLines={1} style={[styles.label, styles.sharedLabel]}>
        {t("items.sharedWith", { name: displayName })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    borderRadius: radius.sm,
    flexDirection: "row",
    gap: spacing.xs,
    maxWidth: "100%",
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  label: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    lineHeight: 16,
  },
  shared: {
    backgroundColor: colors.sharedBg,
    borderColor: colors.sharedBorder,
    borderWidth: 1,
  },
  sharedLabel: {
    color: colors.shared,
    flexShrink: 1,
  },
});
