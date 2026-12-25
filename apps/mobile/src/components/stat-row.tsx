import { colors, fonts, spacing } from "@/theme";
import { useCardContentWidth } from "@hooks/useCardContentWidth";
import { statsFitInColumns } from "@utils/adaptiveLayout";
import { StyleSheet, Text, View } from "react-native";

export interface Stat {
  label: string;
  value: string;
  unit?: string;
}

/** Up to three plain figures, stacked when they would crowd each other. Never a score, target, or trend. */
export function StatRow({ stats }: { stats: Stat[] }) {
  const { width, fontScale } = useCardContentWidth();
  const columns = statsFitInColumns(stats, width, fontScale);

  return (
    <View style={columns ? styles.row : null}>
      {stats.map((stat, index) => (
        <View
          key={stat.label}
          accessible
          accessibilityLabel={`${stat.label}: ${stat.value} ${stat.unit ?? ""}`.trim()}
          style={[
            styles.cell,
            columns ? styles.column : styles.stacked,
            index > 0 ? (columns ? styles.dividedColumn : styles.dividedStacked) : null,
          ]}
        >
          <Text style={styles.label}>{stat.label}</Text>
          <Text style={styles.value}>
            {stat.value}
            {stat.unit ? <Text style={styles.unit}>{`\u00a0${stat.unit}`}</Text> : null}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
  },
  cell: {
    alignItems: "center",
    paddingHorizontal: spacing.xs,
  },
  column: {
    flex: 1,
    justifyContent: "space-between",
  },
  stacked: {
    paddingVertical: spacing.sm,
  },
  dividedColumn: {
    borderLeftColor: colors.borderSubtle,
    borderLeftWidth: 1,
  },
  dividedStacked: {
    borderTopColor: colors.borderSubtle,
    borderTopWidth: 1,
  },
  label: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 16,
    textAlign: "center",
  },
  value: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 30,
    lineHeight: 38,
    marginTop: 2,
  },
  unit: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
  },
});
