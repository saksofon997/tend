import { LIFE_AREA_ORDER } from "@/constants";
import { colors, fonts, radius, spacing } from "@/theme";
import { Chip } from "@components/chip";
import { lifeAreaIcon } from "@components/life-area-icon";
import { lifeAreaLabel, presetLabel, t } from "@i18n";
import { PRESETS_BY_AREA } from "@tend/domain";
import type { LifeArea, TendPreset } from "@tend/domain";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

interface PresetSuggestionsProps {
  onSelect: (preset: TendPreset) => void;
  selectedPresetName?: string;
}

export function PresetSuggestions({ onSelect, selectedPresetName }: PresetSuggestionsProps) {
  const [selectedArea, setSelectedArea] = useState<Exclude<LifeArea, "personal">>("self_care");
  const presets = PRESETS_BY_AREA[selectedArea];

  return (
    <View accessibilityLabel={t("items.add.suggestions.label")} style={styles.container}>
      <Text style={styles.hint}>{t("items.add.suggestions.hint")}</Text>

      <ScrollView
        horizontal
        contentContainerStyle={styles.areaRowContent}
        showsHorizontalScrollIndicator={false}
        style={styles.areaRow}
      >
        {LIFE_AREA_ORDER.map((area) => (
          <Chip
            key={area}
            label={lifeAreaLabel(area)}
            Icon={lifeAreaIcon(area)}
            selected={selectedArea === area}
            onPress={() => setSelectedArea(area)}
          />
        ))}
      </ScrollView>

      <View style={styles.chipRow}>
        {presets.map((preset) => (
          <Chip
            key={preset.name}
            label={presetLabel(preset.name)}
            selected={selectedPresetName === preset.name}
            onPress={() => onSelect(preset)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    borderColor: colors.borderSubtle,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.md,
    marginBottom: spacing.lg,
    padding: spacing.lg,
  },
  hint: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  areaRow: {
    flexGrow: 0,
    marginHorizontal: -spacing.lg,
  },
  areaRowContent: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
});
