import { ITEM_NAME_MAX_LENGTH, isPresetRhythm, todayDateInputValue } from "@/constants";
import { colors, fonts, radius, spacing } from "@/theme";
import { DatePickerField } from "@components/date-picker-field";
import { ErrorReveal } from "@components/error-reveal";
import { FormField, formInputStyles } from "@components/form-field";
import { LifeAreaPicker } from "@components/life-area-picker";
import { PrimaryButton } from "@components/primary-button";
import { Reveal } from "@components/reveal";
import { RhythmPicker } from "@components/rhythm-picker";
import { TypeSelector } from "@components/type-selector";
import { useReducedMotion } from "@hooks/useReducedMotion";
import { t } from "@i18n";
import { getItemFormErrorFeedback, getItemFormOptionsSummary } from "@utils/itemFormFeedback";
import type { ItemFormValues } from "@utils/itemFormValidation";
import { prepareItemFormSubmission } from "@utils/itemFormValidation";
import { SECTION_MOTION } from "@utils/motion";
import { ChevronDown } from "lucide-react-native";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

interface ItemFormProps {
  values: ItemFormValues;
  onChange: (patch: Partial<ItemFormValues>) => void;
  onSubmit: (values: ItemFormValues) => void | Promise<void>;
  submitLabel: string;
  submittingLabel: string;
  submitting?: boolean;
  formError?: string | null;
  onRevealError?: (field: View, animated: boolean) => void;
  /** Called before content below a trigger starts to shrink. */
  onBeforeCollapse?: () => void;
  /** Keeps area, last tended, and sharing folded away until asked for. */
  foldOptional?: boolean;
}

export function ItemForm({
  values,
  onChange,
  onSubmit,
  submitLabel,
  submittingLabel,
  submitting = false,
  formError = null,
  onRevealError,
  onBeforeCollapse,
  foldOptional = false,
}: ItemFormProps) {
  const todayDate = useMemo(() => todayDateInputValue(), []);
  const [optionalOpen, setOptionalOpen] = useState(!foldOptional);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [customRhythmDraft, setCustomRhythmDraft] = useState(() =>
    isPresetRhythm(values.rhythmDays) ? null : String(values.rhythmDays),
  );

  const [errorFeedback, setErrorFeedback] =
    useState<ReturnType<typeof getItemFormErrorFeedback>>(null);
  const errorFieldRef = useRef<View>(null);
  const firstError = errorFeedback?.firstError;
  const optionsSummary = !optionalOpen ? getItemFormOptionsSummary(values, todayDate) : "";

  const reduceMotion = useReducedMotion();
  const [restingOpen, setRestingOpen] = useState(optionalOpen);
  const optionsMoving = restingOpen !== optionalOpen;
  const chevronTurn = useRef(new Animated.Value(optionalOpen ? 1 : 0)).current;
  const nameInputRef = useRef<TextInput>(null);
  const rhythmInputRef = useRef<TextInput>(null);
  const emailInputRef = useRef<TextInput>(null);

  useEffect(() => {
    const toValue = optionalOpen ? 1 : 0;
    if (reduceMotion) {
      chevronTurn.setValue(toValue);
      return;
    }
    const animation = Animated.timing(chevronTurn, {
      duration: SECTION_MOTION.duration,
      easing: Easing.bezier(...SECTION_MOTION.bezier),
      toValue,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [chevronTurn, optionalOpen, reduceMotion]);

  useLayoutEffect(() => {
    // A section still opening would clamp the scroll short of the field.
    if (!firstError || optionsMoving) return;

    // Wait for the newly expanded fields and inline error to be laid out.
    const frame = requestAnimationFrame(() => {
      if (Keyboard.isVisible()) {
        const input = {
          name: nameInputRef,
          rhythmDays: rhythmInputRef,
          lastTendedDate: null,
          sharedWithEmail: emailInputRef,
        }[firstError.field];
        if (input) input.current?.focus();
        else Keyboard.dismiss();
      }
      if (errorFieldRef.current) onRevealError?.(errorFieldRef.current, !reduceMotion);
      AccessibilityInfo.announceForAccessibility(firstError.message);
      setErrorFeedback(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [firstError, optionsMoving, onRevealError, reduceMotion]);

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
          ref={nameInputRef}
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
          inputRef={rhythmInputRef}
          onSelectPreset={(rhythmDays) => {
            if (customRhythmDraft !== null) onBeforeCollapse?.();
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
          onPress={() => {
            if (optionalOpen) onBeforeCollapse?.();
            setOptionalOpen(!optionalOpen);
          }}
          style={styles.moreOptions}
        >
          <View style={styles.moreOptionsLabels}>
            <Text style={styles.moreOptionsText}>{t("items.add.moreOptions")}</Text>
            {optionsSummary ? <Text style={styles.optionsSummary}>{optionsSummary}</Text> : null}
          </View>
          <Animated.View
            style={{
              transform: [
                {
                  rotate: chevronTurn.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["0deg", "180deg"],
                  }),
                },
              ],
            }}
          >
            <ChevronDown size={16} strokeWidth={1.5} color={colors.primary} />
          </Animated.View>
        </Pressable>
      ) : null}

      <Reveal
        shown={optionalOpen}
        animate={!reduceMotion}
        onRest={() => setRestingOpen(optionalOpen)}
      >
        <FormField label={t("items.add.lifeArea.label")} helper={t("items.add.lifeArea.helper")}>
          <LifeAreaPicker
            selected={values.lifeArea}
            onChange={(lifeArea) => updateField("lifeArea", lifeArea)}
            includeNone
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
            ref={emailInputRef}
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
      </Reveal>

      <ErrorReveal message={formError}>
        {(message) => (
          <View style={styles.formErrorBox} accessibilityRole="alert">
            <Text style={styles.formErrorText}>{message}</Text>
          </View>
        )}
      </ErrorReveal>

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
