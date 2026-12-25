import { lifeAreaLabel, t } from "@i18n";
import { formatDisplayDate } from "./dates";
import type { ItemFormValues } from "./itemFormValidation";

const fieldsInDisplayOrder = ["name", "rhythmDays", "lastTendedDate", "sharedWithEmail"] as const;

export function getItemFormErrorFeedback(errors: Record<string, string> | null) {
  const field = fieldsInDisplayOrder.find((key) => errors?.[key]);
  if (!errors || !field) return null;

  return {
    firstError: { field, message: errors[field] },
    revealOptions: Boolean(errors.lastTendedDate || errors.sharedWithEmail),
  };
}

export function getItemFormOptionsSummary(values: ItemFormValues, today: string) {
  const summary = [];

  if (values.lifeArea) summary.push(lifeAreaLabel(values.lifeArea));
  if (values.lastTendedDate && values.lastTendedDate !== today) {
    summary.push(
      t("items.add.moreOptions.dateSummary", { date: formatDisplayDate(values.lastTendedDate) }),
    );
  }
  if (values.sharedWithEmail.trim()) summary.push(t("items.add.moreOptions.emailSummary"));

  return summary.join(" · ");
}
