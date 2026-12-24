import { t } from "@i18n";
import { serbianDayForms } from "@tend/domain";

export function formatRelativeFromDays(daysSince: number | null): string {
  if (daysSince === null) {
    return t("relative.lastTendedNever");
  }

  if (daysSince === 0) {
    return t("relative.lastTendedToday");
  }

  if (daysSince === 1) {
    return t("relative.lastTendedYesterday");
  }

  return t("relative.lastTendedDaysAgo", { days: daysSince, ...serbianDayForms(daysSince) });
}

/** For rows where a clock icon already says "last tended". */
export function formatRelativeShort(daysSince: number | null): string {
  if (daysSince === null) {
    return t("relative.short.never");
  }

  if (daysSince === 0) {
    return t("relative.short.today");
  }

  if (daysSince === 1) {
    return t("relative.short.yesterday");
  }

  return t("relative.short.daysAgo", { days: daysSince, ...serbianDayForms(daysSince) });
}
