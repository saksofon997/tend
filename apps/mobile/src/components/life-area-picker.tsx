import { LIFE_AREA_ORDER } from "@/constants";
import { spacing } from "@/theme";
import { Chip } from "@components/chip";
import { lifeAreaIcon } from "@components/life-area-icon";
import { lifeAreaLabel, t } from "@i18n";
import type { LifeArea } from "@tend/domain";
import { StyleSheet, View } from "react-native";

export function LifeAreaPicker({
  selected,
  onChange,
  includeNone = false,
}: {
  selected: LifeArea | null;
  onChange: (area: LifeArea | null) => void;
  includeNone?: boolean;
}) {
  return (
    <View style={styles.chipRow}>
      {includeNone ? (
        <Chip
          label={t("common.none")}
          selected={selected === null}
          onPress={() => onChange(null)}
        />
      ) : null}
      {LIFE_AREA_ORDER.map((area) => (
        <Chip
          key={area}
          label={lifeAreaLabel(area)}
          Icon={lifeAreaIcon(area)}
          selected={selected === area}
          onPress={() => onChange(area)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
});
