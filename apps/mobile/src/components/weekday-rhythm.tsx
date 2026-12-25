import { WEEKDAYS } from "@/constants";
import { colors, fonts, spacing, thoughtRadius } from "@/theme";
import { useCardContentWidth } from "@hooks/useCardContentWidth";
import { getLocale, t } from "@i18n";
import { weekOrder } from "@tend/domain";
import { weekdaysFitInRow } from "@utils/adaptiveLayout";
import { StyleSheet, Text, View } from "react-native";

export function WeekdayRhythm({
  counts,
}: {
  counts: readonly { weekday: number; count: number }[];
}) {
  const { width, fontScale } = useCardContentWidth();
  const days = weekOrder(counts, getLocale()).map((entry) => {
    const name = t(WEEKDAYS[entry.weekday]);
    return { ...entry, name, label: name.slice(0, 3) };
  });
  const inRow = weekdaysFitInRow(days, width, fontScale);

  return (
    <View style={inRow ? styles.row : styles.list} accessibilityLabel={t("checkIn.weekday.label")}>
      {days.map((day) => {
        const active = day.count > 0;
        return (
          <View
            key={day.weekday}
            accessible
            accessibilityLabel={`${day.name}. ${t("checkIn.tendedMoments", { count: day.count })}`}
            style={inRow ? styles.cell : styles.listItem}
          >
            {inRow ? null : <Text style={styles.name}>{day.name}</Text>}
            <View
              style={[
                styles.count,
                inRow ? styles.countInRow : styles.countInList,
                active ? styles.countActive : null,
              ]}
            >
              <Text style={[styles.countText, active ? styles.countTextActive : null]}>
                {day.count}
              </Text>
            </View>
            {inRow ? <Text style={styles.label}>{day.label}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  list: {
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  cell: {
    alignItems: "center",
    flex: 1,
    minWidth: 0,
  },
  listItem: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
  },
  name: {
    color: colors.text,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 14,
  },
  count: {
    alignItems: "center",
    backgroundColor: colors.muted,
    borderColor: colors.border,
    ...thoughtRadius,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 42,
  },
  countInRow: {
    width: "100%",
  },
  countInList: {
    minWidth: 72,
    paddingHorizontal: spacing.sm,
  },
  countActive: {
    backgroundColor: colors.freshBg,
    borderColor: colors.fresh,
  },
  countText: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemibold,
    fontSize: 14,
  },
  countTextActive: {
    color: colors.fresh,
  },
  label: {
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
    marginTop: spacing.xs,
  },
});
