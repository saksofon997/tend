import { ITEM_NAME_MAX_LENGTH, todayDateInputValue } from "@/constants";
import { colors, fonts, radius, spacing } from "@/theme";
import { DatePickerField } from "@components/date-picker-field";
import { FormField, formInputStyles } from "@components/form-field";
import { LifeAreaPicker } from "@components/life-area-picker";
import { PrimaryButton } from "@components/primary-button";
import { RhythmPicker } from "@components/rhythm-picker";
import { TypeSelector } from "@components/type-selector";
import { t } from "@i18n";
import type { ItemFormValues } from "@utils/itemFormValidation";
import { validateItemForm } from "@utils/itemFormValidation";
import { ChevronDown } from "lucide-react-native";
import { type Ref, useImperativeHandle, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

// Sent while the sheet is still closing, the event loses to Android returning focus to the opener.
const FOCUS_AFTER_SHEET_MS = 400;

export interface ItemFormHandle {
  /** Fills the given fields, clears their errors, and moves accessibility focus to the name. */
  fill: (patch: Partial<ItemFormValues>) => void;
}

interface ItemFormProps {
  ref?: Ref<ItemFormHandle>;
  values: ItemFormValues;
  onChange: (patch: Partial<ItemFormValues>) => void;
  onSubmit: (values: ItemFormValues) => void | Promise<void>;
  submitLabel: string;
  submittingLabel: string;
  submitting?: boolean;
  formError?: string | null;
  /** Folds area, last tended, and sharing away below the submit button until asked for. */
  foldOptional?: boolean;
}

export function ItemForm({
  ref,
  values,
  onChange,
  onSubmit,
  submitLabel,
  submittingLabel,
  submitting = false,
  formError = null,
  foldOptional = false,
}: ItemFormProps) {
  const todayDate = useMemo(() => todayDateInputValue(), []);
  const [optionalOpen, setOptionalOpen] = useState(!foldOptional);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [fillCount, setFillCount] = useState(0);
  const nameRef = useRef<TextInput>(null);

  useImperativeHandle(ref, () => ({
    fill(patch) {
      onChange(patch);
      setFieldErrors((current) =>
        Object.fromEntries(Object.entries(current).filter(([field]) => !(field in patch))),
      );
      setFillCount((count) => count + 1);
      setTimeout(() => {
        if (nameRef.current) {
          AccessibilityInfo.sendAccessibilityEvent(nameRef.current, "focus");
        }
      }, FOCUS_AFTER_SHEET_MS);
    },
  }));

  function updateField<K extends keyof ItemFormValues>(key: K, nextValue: ItemFormValues[K]) {
    onChange({ [key]: nextValue });

    if (fieldErrors[key]) {
      setFieldErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
  }

  async function handleSubmit() {
    const validationErrors = validateItemForm(values, todayDate);

    if (validationErrors) {
      setFieldErrors(validationErrors);
      return;
    }

    setFieldErrors({});
    await onSubmit(values);
  }

  const submitSection = (
    <>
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
    </>
  );

  return (
    <View>
      <FormField
        label={t("items.add.name.label")}
        required
        error={fieldErrors.name}
        counter={{ length: values.name.length, max: ITEM_NAME_MAX_LENGTH }}
      >
        <TextInput
          ref={nameRef}
          maxLength={ITEM_NAME_MAX_LENGTH}
          value={values.name}
          onChangeText={(name) => updateField("name", name.slice(0, ITEM_NAME_MAX_LENGTH))}
          style={[formInputStyles.input, fieldErrors.name ? formInputStyles.inputInvalid : null]}
          placeholder={t("items.add.name.placeholder")}
          placeholderTextColor={colors.textSubtle}
          accessibilityLabel={t("items.add.name.label")}
        />
      </FormField>

      <FormField label={t("items.add.rhythm.label")} error={fieldErrors.rhythmDays}>
        <RhythmPicker
          key={fillCount}
          value={values.rhythmDays}
          onChange={(rhythmDays) => updateField("rhythmDays", rhythmDays)}
          invalid={Boolean(fieldErrors.rhythmDays)}
        />
      </FormField>

      <FormField label={t("items.add.type.label")}>
        <TypeSelector value={values.type} onChange={(type) => updateField("type", type)} />
      </FormField>

      {foldOptional ? submitSection : null}

      {foldOptional ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: optionalOpen }}
          onPress={() => setOptionalOpen((open) => !open)}
          style={styles.moreOptions}
        >
          <Text style={styles.moreOptionsText}>{t("items.add.moreOptions")}</Text>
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
              includeNone
            />
          </FormField>

          <FormField label={t("items.add.lastTended.label")} error={fieldErrors.lastTendedDate}>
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

      {foldOptional ? null : submitSection}
    </View>
  );
}

const styles = StyleSheet.create({
  moreOptions: {
    alignItems: "center",
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: 6,
    marginTop: spacing.md,
    minHeight: 44,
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
