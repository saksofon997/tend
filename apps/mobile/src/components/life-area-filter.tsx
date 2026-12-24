import { LIFE_AREA_ORDER } from "@/constants";
import { spacing } from "@/theme";
import { Chip } from "@components/chip";
import { lifeAreaIcon } from "@components/life-area-icon";
import { lifeAreaLabel, t } from "@i18n";
import { type LifeArea, lifeAreasInUse } from "@tend/domain";
import { useMemo } from "react";
import { ScrollView, StyleSheet } from "react-native";

interface LifeAreaFilterProps {
  items: Array<{ lifeArea: LifeArea | null }>;
  selected: LifeArea | null;
  onChange: (area: LifeArea | null) => void;
}

export function LifeAreaFilter({ items, selected, onChange }: LifeAreaFilterProps) {
  const areas = useMemo(() => lifeAreasInUse(items, LIFE_AREA_ORDER), [items]);

  if (areas.length < 2 && selected === null) {
    return null;
  }

  return (
    <ScrollView
      horizontal
      accessibilityLabel={t("filter.byArea.legend")}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}
      style={styles.row}
    >
      <Chip label={t("common.all")} selected={selected === null} onPress={() => onChange(null)} />
      {areas.map((area) => (
        <Chip
          key={area}
          label={lifeAreaLabel(area)}
          Icon={lifeAreaIcon(area)}
          selected={selected === area}
          onPress={() => onChange(area)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexGrow: 0,
    marginBottom: spacing.lg,
    marginHorizontal: -spacing.lg,
  },
  content: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
});
