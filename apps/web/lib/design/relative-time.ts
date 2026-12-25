import type { Locale } from "@/lib/i18n/dictionaries";
import { serbianDayForms } from "@tend/domain";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const DATE_LOCALES: Record<Locale, string> = {
  en: "en-US",
  sr: "sr-Latn-RS",
};

interface RelativeFormatOptions {
  locale?: Locale;
  prefix?: string;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function formatRelativeFromDays(
  daysSince: number | null,
  { locale = "en", prefix }: RelativeFormatOptions = {},
): string {
  if (daysSince === null) {
    if (prefix) {
      return locale === "sr" ? "Nikad pobrinuto" : "Never tended";
    }

    if (locale === "sr") {
      return "Nikad pobrinuto";
    }

    return "Never tended";
  }

  if (daysSince === 0) {
    if (prefix) {
      return locale === "sr" ? `${prefix} danas` : `${prefix} today`;
    }

    if (locale === "sr") {
      return "Pobrinuto danas";
    }

    return "Last tended today";
  }

  if (daysSince === 1) {
    if (prefix) {
      return locale === "sr" ? `${prefix} juče` : `${prefix} yesterday`;
    }

    if (locale === "sr") {
      return "Pobrinuto juče";
    }

    return "Last tended yesterday";
  }

  if (prefix) {
    return locale === "sr"
      ? `${prefix} pre ${daysSince} ${serbianDayForms(daysSince).dana}`
      : `${prefix} ${daysSince} days ago`;
  }

  if (locale === "sr") {
    return `Poslednji put pobrinuto pre ${daysSince} ${serbianDayForms(daysSince).dana}`;
  }

  return `Last tended ${daysSince} days ago`;
}

/** For rows where a clock icon already says "last tended". */
export function formatRelativeShort(daysSince: number | null, locale: Locale = "en"): string {
  const sr = locale === "sr";
  if (daysSince === null) {
    return sr ? "Još nije" : "Not yet";
  }

  if (daysSince === 0) {
    return sr ? "Danas" : "Today";
  }

  if (daysSince === 1) {
    return sr ? "Juče" : "Yesterday";
  }

  return sr ? `Pre ${daysSince} ${serbianDayForms(daysSince).dana}` : `${daysSince} days ago`;
}

export function formatRelativeTended(
  lastTendedAt: Date | null,
  now = new Date(),
  options: RelativeFormatOptions = {},
): string {
  if (lastTendedAt === null) {
    return formatRelativeFromDays(null, options);
  }

  const days = Math.max(
    0,
    Math.floor((startOfDay(now).getTime() - startOfDay(lastTendedAt).getTime()) / MS_PER_DAY),
  );

  return formatRelativeFromDays(days, options);
}

export function formatRhythm(days: number, locale: Locale = "en"): string {
  if (days === 1) {
    return locale === "sr" ? "Svaki dan" : "Every day";
  }

  if (days === 7) {
    return locale === "sr" ? "Na svakih 7 dana" : "Every 7 days";
  }

  if (days === 14) {
    return locale === "sr" ? "Na svake 2 nedelje" : "Every 2 weeks";
  }

  if (days === 30) {
    return locale === "sr" ? "Jednom mesečno" : "Every month";
  }

  if (locale === "sr") {
    const { svaki, dana } = serbianDayForms(days);
    return `Na ${svaki} ${days} ${dana}`;
  }

  return `Every ${days} days`;
}

export function formatEventDate(
  date: Date | string,
  locale: Locale = "en",
  timeZone?: string,
): string {
  const value = typeof date === "string" ? new Date(date) : date;

  return value.toLocaleDateString(DATE_LOCALES[locale], {
    timeZone,
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDatePickerLabel(value: string, locale: Locale = "en"): string {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);

  return date.toLocaleDateString(DATE_LOCALES[locale], {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateInSentence(value: string, locale: Locale = "en"): string {
  return formatDatePickerLabel(value, locale).replace(/\.$/, "");
}

export function formatCalendarMonthLabel(date: Date, locale: Locale = "en"): string {
  return new Intl.DateTimeFormat(DATE_LOCALES[locale], {
    month: "long",
    year: "numeric",
  }).format(date);
}
