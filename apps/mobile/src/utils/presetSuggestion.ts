import { t } from "@i18n";
import type { TendPreset } from "@tend/domain";
import type { ItemFormValues } from "@utils/itemFormValidation";

export type SuggestedFields = Pick<ItemFormValues, "name" | "type" | "rhythmDays" | "lifeArea">;

const SUGGESTED_FIELDS = ["name", "rhythmDays", "type", "lifeArea"] as const;

export function suggestedFields({ name, type, rhythmDays, lifeArea }: TendPreset): SuggestedFields {
  return { name, type, rhythmDays, lifeArea };
}

/** Fields the person changed since `baseline` (the blank form or the last suggestion) that `next` would overwrite. */
export function editedFieldsReplacedBy(
  next: SuggestedFields,
  current: SuggestedFields,
  baseline: SuggestedFields,
): Array<keyof SuggestedFields> {
  return SUGGESTED_FIELDS.filter((field) => {
    if (field === "name" && !current.name.trim()) {
      return false;
    }

    return current[field] !== baseline[field] && current[field] !== next[field];
  });
}

export function replacementMessage(fields: Array<keyof SuggestedFields>): string {
  const labels: Record<keyof SuggestedFields, string> = {
    name: t("items.add.name.label"),
    rhythmDays: t("items.add.rhythm.label"),
    type: t("items.add.suggestions.replace.type"),
    lifeArea: t("items.add.lifeArea.label"),
  };

  return t("items.add.suggestions.replace.message", {
    fields: fields.map((field) => labels[field]).join(", "),
  });
}
