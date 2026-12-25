import { ITEM_NAME_MAX_LENGTH, isPresetRhythm } from "@/constants";
import { colors, fonts, radius, spacing } from "@/theme";
import { DatePickerField } from "@components/date-picker-field";
import { FormField, formInputStyles } from "@components/form-field";
import { LifeAreaPicker } from "@components/life-area-picker";
import { PrimaryButton } from "@components/primary-button";
import { RhythmPicker } from "@components/rhythm-picker";
import { TypeSelector } from "@components/type-selector";
import { t } from "@i18n";
import { calendarDateString } from "@tend/domain";
import { getItemFormErrorFeedback, getItemFormOptionsSummary } from "@utils/itemFormFeedback";
import type { ItemFormValues } from "@utils/itemFormValidation";
import { prepareItemFormSubmission } from "@utils/itemFormValidation";
import { ChevronDown } from "lucide-react-native";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

interface ItemFormProps {
  timeZone: string;
  values: ItemFormValues;
  onChange: (patch: Partial<ItemFormValues>) => void;
  onSubmit: (values: ItemFormValues) => void | Promise<void>;
  submitLabel: string;
  submittingLabel: string;
  submitting?: boolean;
  formError?: string | null;
  onRevealError?: (field: View) => void;
  /** Keeps area, last tended, and sharing folded away until asked for. */
  foldOptional?: boolean;
  optionalInitiallyOpen?: boolean;
}

export function ItemForm({
  timeZone,
  values,
  onChange,
  onSubmit,
  submitLabel,
  submittingLabel,
  submitting = false,
  formError = null,
  onRevealError,
  foldOptional = false,
  optionalInitiallyOpen = !foldOptional,
}: ItemFormProps) {
  const todayDate = calendarDateString(new Date(), timeZone);
  const [optionalOpen, setOptionalOpen] = useState(optionalInitiallyOpen);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [customRhythmDraft, setCustomRhythmDraft] = useState(() =>
    isPresetRhythm(values.rhythmDays) ? null : String(values.rhythmDays),
  );

  const [errorFeedback, setErrorFeedback] =
    useState<ReturnType<typeof getItemFormErrorFeedback>>(null);
  const errorFieldRef = useRef<View>(null);
  const firstError = errorFeedback?.firstError;
  const optionsSummary = !optionalOpen ? getItemFormOptionsSummary(values, todayDate) : "";

  useLayoutEffect(() => {
    if (!firstError) return;

    // Wait for the newly expanded fields and inline error to be laid out.
    const frame = requestAnimationFrame(() => {
      if (errorFieldRef.current) onRevealError?.(errorFieldRef.current);
      AccessibilityInfo.announceForAccessibility(firstError.message);
    });
    return () => cancelAnimationFrame(frame);
  }, [firstError, onRevealError]);

  function clearFieldError(key: keyof ItemFormValues) {
    if (firstError?.field === key) setErrorFeedback(null);

    if (fieldErrors[key]) {
      setFieldErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
  }

  function updateField<K extends keyof ItemFormValues>(key: K, nextValue: ItemFormValues[K]) {
    onChange({ [key]: nextValue });
    clearFieldError(key);
  }

  async function handleSubmit() {
    const submission = prepareItemFormSubmission(values, todayDate, customRhythmDraft);

    if ("errors" in submission) {
      const feedback = getItemFormErrorFeedback(submission.errors);
      Keyboard.dismiss();
      setFieldErrors(submission.errors);
      setErrorFeedback(feedback);
      if (feedback?.revealOptions) setOptionalOpen(true);
      return;
    }

    setFieldErrors({});
    setErrorFeedback(null);
    await onSubmit(submission.values);
  }

  return (
    <View>
      <FormField
        label={t("items.add.name.label")}
        required
        error={fieldErrors.name}
        fieldRef={firstError?.field === "name" ? errorFieldRef : undefined}
        counter={{ length: values.name.length, max: ITEM_NAME_MAX_LENGTH }}
      >
        <TextInput
          maxLength={ITEM_NAME_MAX_LENGTH}
          value={values.name}
          onChangeText={(name) => updateField("name", name.slice(0, ITEM_NAME_MAX_LENGTH))}
          style={[formInputStyles.input, fieldErrors.name ? formInputStyles.inputInvalid : null]}
          placeholder={t("items.add.name.placeholder")}
          placeholderTextColor={colors.textSubtle}
          accessibilityLabel={t("items.add.name.label")}
        />
      </FormField>

      <FormField label={t("items.add.type.label")}>
        <TypeSelector value={values.type} onChange={(type) => updateField("type", type)} />
      </FormField>

      <FormField
        label={t("items.add.rhythm.label")}
        error={fieldErrors.rhythmDays}
        fieldRef={firstError?.field === "rhythmDays" ? errorFieldRef : undefined}
      >
        <RhythmPicker
          value={values.rhythmDays}
          customDraft={customRhythmDraft}
          onSelectPreset={(rhythmDays) => {
            setCustomRhythmDraft(null);
            updateField("rhythmDays", rhythmDays);
          }}
          onChangeCustomDraft={(draft) => {
            setCustomRhythmDraft(draft);
            clearFieldError("rhythmDays");
          }}
          invalid={Boolean(fieldErrors.rhythmDays)}
        />
      </FormField>

      {foldOptional ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: optionalOpen }}
          onPress={() => setOptionalOpen((open) => !open)}
          style={styles.moreOptions}
        >
          <View style={styles.moreOptionsLabels}>
            <Text style={styles.moreOptionsText}>{t("items.add.moreOptions")}</Text>
            {optionsSummary ? <Text style={styles.optionsSummary}>{optionsSummary}</Text> : null}
          </View>
          <View style={optionalOpen ? styles.chevronOpen : null}>
            <ChevronDown size={16} strokeWidth={1.5} color={colors.primary} />
          </View>
        </Pressable>
      ) : null}

      {optionalOpen ? (
        <>
          <FormField label={t("items.add.lifeArea.label")} helper={t("items.add.lifeArea.helper")}>
            <LifeAreaPicker
              selected={values.lifeArea}
              onChange={(lifeArea) => updateField("lifeArea", lifeArea)}
            />
          </FormField>

          <FormField
            label={t("items.add.lastTended.label")}
            error={fieldErrors.lastTendedDate}
            fieldRef={firstError?.field === "lastTendedDate" ? errorFieldRef : undefined}
          >
            <DatePickerField
              value={values.lastTendedDate}
              onChange={(lastTendedDate) => updateField("lastTendedDate", lastTendedDate)}
              maxDate={todayDate}
              invalid={Boolean(fieldErrors.lastTendedDate)}
            />
          </FormField>

          <FormField
            label={t("items.add.sharedWith.label")}
            helper={t("items.add.sharedWith.helper")}
            error={fieldErrors.sharedWithEmail}
            fieldRef={firstError?.field === "sharedWithEmail" ? errorFieldRef : undefined}
          >
            <TextInput
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              inputMode="email"
              value={values.sharedWithEmail}
              onChangeText={(sharedWithEmail) => updateField("sharedWithEmail", sharedWithEmail)}
              style={[
                formInputStyles.input,
                fieldErrors.sharedWithEmail ? formInputStyles.inputInvalid : null,
              ]}
              placeholder={t("items.add.sharedWith.placeholder")}
              placeholderTextColor={colors.textSubtle}
              accessibilityLabel={t("items.add.sharedWith.label")}
            />
          </FormField>
        </>
      ) : null}

      {formError ? (
        <View style={styles.formErrorBox} accessibilityRole="alert">
          <Text style={styles.formErrorText}>{formError}</Text>
        </View>
      ) : null}

      <PrimaryButton
        label={submitting ? submittingLabel : submitLabel}
        disabled={submitting}
        onPress={handleSubmit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  moreOptions: {
    alignItems: "center",
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: 6,
    marginBottom: spacing.md,
    minHeight: 44,
  },
  moreOptionsLabels: {
    flexShrink: 1,
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  optionsSummary: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
  },
  moreOptionsText: {
    color: colors.primary,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
  chevronOpen: {
    transform: [{ rotate: "180deg" }],
  },
  formErrorBox: {
    backgroundColor: colors.errorBg,
    borderRadius: radius.md,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  formErrorText: {
    color: colors.error,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
});
