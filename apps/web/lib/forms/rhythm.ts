import { type Locale, dictionaries } from "@/lib/i18n/dictionaries";
import { RHYTHM_MAX_DAYS, RHYTHM_MIN_DAYS } from "@/lib/onboarding/constants";

export const RHYTHM_CUSTOM_SELECT_VALUE = "custom";

export function rhythmDaysFieldError(days: number, locale: Locale = "en"): string | null {
  if (!Number.isInteger(days)) {
    return dictionaries[locale]["errors.item.rhythmInteger"];
  }

  if (days < RHYTHM_MIN_DAYS) {
    return dictionaries[locale]["errors.item.rhythmMin"];
  }

  if (days > RHYTHM_MAX_DAYS) {
    return dictionaries[locale]["errors.item.rhythmMax"];
  }

  return null;
}
