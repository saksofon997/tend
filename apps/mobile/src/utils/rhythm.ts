import { RHYTHM_MAX_DAYS, RHYTHM_MIN_DAYS } from "@/constants";
import { t } from "@i18n";
import { serbianDayForms } from "@tend/domain";

export const RHYTHM_CUSTOM_SELECT_VALUE = "custom";

export function rhythmDaysFieldError(days: number): string | null {
  if (!Number.isInteger(days)) {
    return t("errors.item.rhythmInteger");
  }

  if (days < RHYTHM_MIN_DAYS) {
    return t("errors.item.rhythmMin");
  }

  if (days > RHYTHM_MAX_DAYS) {
    return t("errors.item.rhythmMax");
  }

  return null;
}

export function formatRhythm(days: number): string {
  if (days === 1) {
    return t("items.rhythm.daily");
  }

  if (days === 7) {
    return t("items.rhythm.everySeven");
  }

  if (days === 14) {
    return t("items.rhythm.everyTwoWeeks");
  }

  if (days === 30) {
    return t("items.rhythm.monthly");
  }

  return t("items.rhythm.everyDays", { days, ...serbianDayForms(days) });
}
