import { getLocale } from "@i18n";

export function dateLocale() {
  return getLocale() === "sr" ? "sr-Latn-RS" : "en-US";
}

function parseDateValue(value: string | Date) {
  if (value instanceof Date) {
    return value;
  }

  if (/^\d{4,}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(0);
    date.setFullYear(year ?? 1970, (month ?? 1) - 1, day ?? 1);
    return date;
  }

  return new Date(value);
}

export function formatDisplayDate(value: string | Date) {
  return new Intl.DateTimeFormat(dateLocale(), {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parseDateValue(value));
}

export function formatDateInSentence(value: string | Date) {
  return formatDisplayDate(value).replace(/\.$/, "");
}
