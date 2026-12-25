import { RHYTHM_OPTIONS } from "@/constants";
import { colors, fonts, spacing } from "@/theme";
import { RHYTHM_CUSTOM_SELECT_VALUE } from "@/utils/rhythm";
import { Chip } from "@components/chip";
import { formInputStyles } from "@components/form-field";
import { t } from "@i18n";
import { StyleSheet, Text, TextInput, View } from "react-native";

interface RhythmPickerProps {
  value: number;
  customDraft: string | null;
  onSelectPreset: (days: number) => void;
  onChangeCustomDraft: (draft: string) => void;
  invalid?: boolean;
}

export function RhythmPicker({
  value,
  customDraft,
  onSelectPreset,
  onChangeCustomDraft,
  invalid = false,
}: RhythmPickerProps) {
  const isCustomMode = customDraft !== null;

  return (
    <View style={styles.container}>
      <View style={styles.chipRow}>
        {RHYTHM_OPTIONS.map((option) => (
          <Chip
            key={option.days}
            label={t(option.labelKey)}
            selected={!isCustomMode && value === option.days}
            onPress={() => onSelectPreset(option.days)}
          />
        ))}
        <Chip
          label={t("items.add.rhythm.custom")}
          selected={isCustomMode}
          onPress={() => {
            if (!isCustomMode) {
              onChangeCustomDraft(String(value));
            }
          }}
        />
      </View>

      {isCustomMode ? (
        <View style={styles.customField}>
          <TextInput
            value={customDraft}
            onChangeText={onChangeCustomDraft}
            keyboardType="number-pad"
            style={[formInputStyles.input, invalid ? formInputStyles.inputInvalid : null]}
            placeholder={t("items.add.rhythm.daysPlaceholder")}
            placeholderTextColor={colors.textSubtle}
            accessibilityLabel={t("items.add.rhythm.customLabel")}
          />
          <Text style={styles.helper}>{t("items.add.rhythm.customHelper")}</Text>
        </View>
      ) : null}
    </View>
  );
}

// Exported for tests that assert the custom sentinel matches web.
export { RHYTHM_CUSTOM_SELECT_VALUE };

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  customField: {
    gap: spacing.xs,
  },
  helper: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
});
