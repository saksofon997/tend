import type { ItemFormValues } from "@/components/forms/item-form";
import { rhythmDaysFieldError } from "@/lib/forms/rhythm";
import { type Locale, type TranslationKey, dictionaries } from "@/lib/i18n/dictionaries";
import { ITEM_NAME_MAX_LENGTH } from "@/lib/items/constants";

function copy(
  locale: Locale,
  key: TranslationKey,
  params: Record<string, string | number> = {},
): string {
  let value = dictionaries[locale][key] ?? dictionaries.en[key];

  for (const [paramKey, paramValue] of Object.entries(params)) {
    value = value.replace(`{{${paramKey}}}`, String(paramValue));
  }

  return value;
}

export function validateItemForm(
  values: ItemFormValues,
  todayDate: string,
  locale: Locale = "en",
  { lastTendedOptional = false }: { lastTendedOptional?: boolean } = {},
): Record<string, string> | null {
  const errors: Record<string, string> = {};
  const trimmedName = values.name.trim();

  if (!trimmedName) {
    errors.name = copy(locale, "errors.item.nameRequired");
  } else if (trimmedName.length > ITEM_NAME_MAX_LENGTH) {
    errors.name = copy(locale, "errors.item.nameTooLong", { max: ITEM_NAME_MAX_LENGTH });
  }

  if (!values.lastTendedDate && !lastTendedOptional) {
    errors.lastTendedDate = copy(locale, "errors.item.lastTendedRequired");
  } else if (values.lastTendedDate > todayDate) {
    errors.lastTendedDate = copy(locale, "errors.item.lastTendedFuture");
  }

  const rhythmError = rhythmDaysFieldError(values.rhythmDays, locale);
  if (rhythmError) {
    errors.rhythmDays = rhythmError;
  }

  const sharedWithEmail = values.sharedWithEmail.trim();
  if (sharedWithEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sharedWithEmail)) {
    errors.sharedWithEmail = copy(locale, "errors.item.friendEmailInvalid");
  }

  return Object.keys(errors).length > 0 ? errors : null;
}
