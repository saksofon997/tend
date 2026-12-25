import { t } from "@i18n";
import { formatDisplayDate } from "@utils/dates";

export function dateValueText(value: string, placeholder?: string) {
  if (value) {
    return formatDisplayDate(value);
  }

  return placeholder ?? t("common.noDateSelected");
}

export function pickerTriggerAccessibility(label: string, valueText: string, expanded: boolean) {
  return {
    accessibilityRole: "button" as const,
    accessibilityLabel: label,
    accessibilityValue: { text: valueText },
    accessibilityState: { expanded },
  };
}
