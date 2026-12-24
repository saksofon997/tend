import { colors, fonts, spacing } from "@/theme";
import { StyleSheet, Text, View } from "react-native";

export interface Stat {
  label: string;
  value: string;
  unit?: string;
}

/** Up to three plain figures side by side. Never a score, target, or trend. */
export function StatRow({ stats }: { stats: Stat[] }) {
  return (
    <View style={styles.row}>
      {stats.map((stat, index) => (
        <View
          key={stat.label}
          accessible
          accessibilityLabel={`${stat.label}: ${stat.value} ${stat.unit ?? ""}`.trim()}
          style={[styles.cell, index > 0 ? styles.divided : null]}
        >
          <Text style={styles.label}>{stat.label}</Text>
          <Text style={styles.value}>
            {stat.value}
            {stat.unit ? <Text style={styles.unit}> {stat.unit}</Text> : null}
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
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: spacing.xs,
  },
  divided: {
    borderLeftColor: colors.borderSubtle,
    borderLeftWidth: 1,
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
