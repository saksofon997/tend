import { RHYTHM_OPTIONS } from "@/constants";
import { colors, fonts, spacing } from "@/theme";
import { RHYTHM_CUSTOM_SELECT_VALUE } from "@/utils/rhythm";
import { Chip } from "@components/chip";
import { formInputStyles } from "@components/form-field";
import { Reveal } from "@components/reveal";
import { useReducedMotion } from "@hooks/useReducedMotion";
import { t } from "@i18n";
import { type Ref, useRef } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

interface RhythmPickerProps {
  value: number;
  customDraft: string | null;
  onSelectPreset: (days: number) => void;
  onChangeCustomDraft: (draft: string) => void;
  invalid?: boolean;
  inputRef?: Ref<TextInput>;
}

export function RhythmPicker({
  value,
  customDraft,
  onSelectPreset,
  onChangeCustomDraft,
  invalid = false,
  inputRef,
}: RhythmPickerProps) {
  const isCustomMode = customDraft !== null;
  const reduceMotion = useReducedMotion();
  const lastDraft = useRef(customDraft ?? "");
  if (customDraft !== null) lastDraft.current = customDraft;

  return (
    <View>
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

      <Reveal shown={isCustomMode} animate={!reduceMotion}>
        <View style={styles.customField}>
          <TextInput
            ref={inputRef}
            value={lastDraft.current}
            onChangeText={(draft) => {
              if (isCustomMode) onChangeCustomDraft(draft);
            }}
            keyboardType="number-pad"
            style={[formInputStyles.input, invalid ? formInputStyles.inputInvalid : null]}
            placeholder={t("items.add.rhythm.daysPlaceholder")}
            placeholderTextColor={colors.textSubtle}
            accessibilityLabel={t("items.add.rhythm.customLabel")}
          />
          <Text style={styles.helper}>{t("items.add.rhythm.customHelper")}</Text>
        </View>
      </Reveal>
    </View>
  );
}

// Exported for tests that assert the custom sentinel matches web.
export { RHYTHM_CUSTOM_SELECT_VALUE };

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  customField: {
    gap: spacing.xs,
    paddingTop: spacing.sm,
  },
  helper: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
});
