import { colors, fonts, spacing, thoughtRadius } from "@/theme";
import { Chip } from "@components/chip";
import { DatePickerField } from "@components/date-picker-field";
import { FormField, formInputStyles } from "@components/form-field";
import { SecondaryButton } from "@components/secondary-button";
import { t } from "@i18n";
import {
  type ActivityCriterion,
  type ActivityFilterValues,
  EMPTY_ACTIVITY_FILTERS,
  activeCriteria,
  hasActivityFilters,
  isDateRangeReversed,
  removeCriterion,
} from "@utils/activityFilters";
import { formatDisplayDate } from "@utils/dates";
import { SlidersHorizontal } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, BackHandler, StyleSheet, Text, TextInput, View } from "react-native";

interface ActivityFiltersProps {
  values: ActivityFilterValues;
  onChange: (values: ActivityFilterValues) => void;
  today?: string;
}

const TYPE_OPTIONS = [
  { value: "", labelKey: "activity.search.typeAll" },
  { value: "must", labelKey: "type.must" },
  { value: "want", labelKey: "type.want" },
] as const;

function criterionLabel(values: ActivityFilterValues, criterion: ActivityCriterion) {
  if (criterion === "type") {
    return t(values.type === "must" ? "type.must" : "type.want");
  }

  return t(criterion === "from" ? "activity.filters.fromDate" : "activity.filters.toDate", {
    date: formatDisplayDate(values[criterion]),
  });
}

export function ActivityFilters({ values, onChange, today }: ActivityFiltersProps) {
  const [expanded, setExpanded] = useState(false);
  const toggleRef = useRef<View>(null);
  const criteria = activeCriteria(values);
  const reversed = isDateRangeReversed(values);

  const focusToggle = useCallback(() => {
    if (toggleRef.current) {
      AccessibilityInfo.sendAccessibilityEvent(toggleRef.current, "focus");
    }
  }, []);

  const dismiss = useCallback(() => {
    setExpanded(false);
    focusToggle();
  }, [focusToggle]);

  useEffect(() => {
    if (!expanded) {
      return;
    }

    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      dismiss();
      return true;
    });

    return () => subscription.remove();
  }, [expanded, dismiss]);

  return (
    <View style={styles.container}>
      <TextInput
        accessibilityLabel={t("activity.search.name")}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder={t("activity.search.namePlaceholder")}
        placeholderTextColor={colors.textMuted}
        returnKeyType="search"
        value={values.name}
        onChangeText={(name) => onChange({ ...values, name })}
        style={formInputStyles.input}
      />

      <View style={styles.wrapRow}>
        <SecondaryButton
          ref={toggleRef}
          Icon={SlidersHorizontal}
          label={t("activity.filters.toggle")}
          expanded={expanded}
          onPress={() => (expanded ? dismiss() : setExpanded(true))}
        />
        {hasActivityFilters(values) ? (
          <SecondaryButton
            label={t("activity.search.clear")}
            onPress={() => {
              onChange(EMPTY_ACTIVITY_FILTERS);
              focusToggle();
            }}
          />
        ) : null}
      </View>

      {criteria.length > 0 ? (
        <View style={styles.wrapRow}>
          {criteria.map((criterion) => {
            const label = criterionLabel(values, criterion);
            return (
              <Chip
                key={criterion}
                label={label}
                removeLabel={t("activity.filters.remove", { filter: label })}
                onPress={() => {
                  onChange(removeCriterion(values, criterion));
                  focusToggle();
                }}
              />
            );
          })}
        </View>
      ) : null}

      {reversed ? (
        <Text accessibilityRole="alert" style={styles.guidance}>
          {t("activity.search.reversedDates")}
        </Text>
      ) : null}

      {expanded ? (
        <View style={styles.panel}>
          <Text accessibilityRole="header" style={styles.panelTitle}>
            {t("activity.search.title")}
          </Text>
          <FormField label={t("activity.search.type")}>
            <View style={styles.wrapRow}>
              {TYPE_OPTIONS.map((option) => (
                <Chip
                  key={option.value}
                  label={t(option.labelKey)}
                  selected={values.type === option.value}
                  onPress={() => onChange({ ...values, type: option.value })}
                />
              ))}
            </View>
          </FormField>
          {(["from", "to"] as const).map((bound) => (
            <FormField key={bound} label={t(`activity.search.${bound}`)}>
              <DatePickerField
                value={values[bound]}
                maxDate={today}
                onChange={(date) => onChange({ ...values, [bound]: date })}
                placeholder={t("activity.search.anyDate")}
                accessibilityLabel={t(`activity.search.${bound}`)}
                invalid={reversed}
              />
            </FormField>
          ))}
          <SecondaryButton label={t("activity.filters.done")} onPress={dismiss} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  wrapRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  guidance: {
    color: colors.error,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
  },
  panel: {
    ...thoughtRadius,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    padding: spacing.lg,
  },
  panelTitle: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 26,
    marginBottom: spacing.md,
  },
});
