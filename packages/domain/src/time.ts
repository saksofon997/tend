export const MS_PER_DAY = 24 * 60 * 60 * 1000;

const CALENDAR_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True for a real YYYY-MM-DD calendar day, not a locale-typed or impossible date. */
export function isCalendarDate(value: string): boolean {
  const match = CALENDAR_DATE_PATTERN.exec(value);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

function padCalendarPart(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatCalendarDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${padCalendarPart(month)}-${padCalendarPart(day)}`;
}

export function calendarDateParts(value: string): { year: number; month: number; day: number } {
  if (!isCalendarDate(value)) {
    throw new Error(`Invalid calendar date: ${value}`);
  }

  const [year, month, day] = value.split("-").map(Number);
  return { year, month, day };
}

/** Local calendar day of `date`, or the day in `timeZone` when provided. */
export function calendarDateString(date: Date, timeZone?: string): string {
  if (timeZone) {
    const parts = zonedParts(date, timeZone);
    return formatCalendarDate(parts.year, parts.month, parts.day);
  }

  return formatCalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

export function shiftCalendarDate(value: string, days: number): string {
  const { year, month, day } = calendarDateParts(value);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return formatCalendarDate(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth() + 1,
    shifted.getUTCDate(),
  );
}

/** The Sunday that starts the week of a calendar day. */
export function calendarWeekStart(value: string): string {
  const { year, month, day } = calendarDateParts(value);
  return shiftCalendarDate(value, -new Date(Date.UTC(year, month - 1, day)).getUTCDay());
}

export function calendarDatesInclusive(from: string, to: string): string[] {
  if (!isCalendarDate(from) || !isCalendarDate(to) || from > to) {
    return [];
  }

  const dates: string[] = [];
  let current = from;
  while (current <= to) {
    dates.push(current);
    current = shiftCalendarDate(current, 1);
    if (dates.length > 4000) {
      break;
    }
  }

  return dates;
}

export function shiftYearMonth(
  year: number,
  month: number,
  deltaMonths: number,
): { year: number; month: number } {
  const shifted = new Date(Date.UTC(year, month - 1 + deltaMonths, 1));
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1 };
}

export function daysBetween(earlier: Date, later: Date): number {
  return Math.floor((later.getTime() - earlier.getTime()) / MS_PER_DAY);
}

export function calendarDaysBetween(earlier: Date, later: Date, timeZone?: string): number {
  const earlierKey = timeZone
    ? calendarDateString(earlier, timeZone)
    : earlier.toISOString().slice(0, 10);
  const laterKey = timeZone
    ? calendarDateString(later, timeZone)
    : later.toISOString().slice(0, 10);
  const [ey, em, ed] = earlierKey.split("-").map(Number);
  const [ly, lm, ld] = laterKey.split("-").map(Number);

  return Math.floor((Date.UTC(ly, lm - 1, ld) - Date.UTC(ey, em - 1, ed)) / MS_PER_DAY);
}

/** Serbian calendars start on Monday, English ones on Sunday. */
export function firstWeekday(locale: "en" | "sr"): 0 | 1 {
  return locale === "sr" ? 1 : 0;
}

/** Seven Sunday-first entries, rotated to start where the reader's week does. */
export function weekOrder<T>(sundayFirst: readonly T[], locale: "en" | "sr"): T[] {
  const start = firstWeekday(locale);
  return [...sundayFirst.slice(start), ...sundayFirst.slice(0, start)];
}

export function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map((part) => Number(part));
  if (
    hours === undefined ||
    minutes === undefined ||
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    throw new Error(`Invalid time format: ${time}`);
  }

  return hours * 60 + minutes;
}

export function dateAtTime(base: Date, minutesFromMidnight: number): Date {
  const result = new Date(base);
  result.setHours(Math.floor(minutesFromMidnight / 60), minutesFromMidnight % 60, 0, 0);
  return result;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat("en-US", { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

// Building a formatter costs far more than using one, and item history converts every event.
const zonedFormatters = new Map<string, Intl.DateTimeFormat>();

function zonedFormatter(zone: string): Intl.DateTimeFormat {
  // Intl accepts any casing, so an exact-string key would let one zone fill the cache.
  const key = zone.toLowerCase();
  const existing = zonedFormatters.get(key);
  if (existing) {
    return existing;
  }

  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  zonedFormatters.set(key, formatter);
  return formatter;
}

function zonedParts(date: Date, timeZone: string) {
  const parts = zonedFormatter(timeZone).formatToParts(date);

  const values = new Map(parts.map((part) => [part.type, Number(part.value)]));
  const hour = values.get("hour") ?? 0;

  return {
    year: values.get("year") ?? date.getUTCFullYear(),
    month: values.get("month") ?? date.getUTCMonth() + 1,
    day: values.get("day") ?? date.getUTCDate(),
    hour: hour === 24 ? 0 : hour,
    minute: values.get("minute") ?? 0,
    second: values.get("second") ?? 0,
  };
}

export function localDateInTimeZone(date: Date, timeZone: string): Date {
  const parts = zonedParts(date, timeZone);
  return new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
}

function timeZoneOffsetMs(date: Date, timeZone: string): number {
  const parts = zonedParts(date, timeZone);
  const zonedAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
    date.getMilliseconds(),
  );

  return zonedAsUtc - date.getTime();
}

function calendarDayAsUtc(date: string): number {
  const { year, month, day } = calendarDateParts(date);
  return Date.UTC(year, month - 1, day);
}

export function zonedCalendarDayStart(date: string, timeZone: string): Date {
  return wallTimeToInstant(calendarDayAsUtc(date), timeZone);
}

export function zonedCalendarDayEnd(date: string, timeZone: string): Date {
  return wallTimeToInstant(calendarDayAsUtc(date) + MS_PER_DAY - 1, timeZone);
}

/** Midday on a calendar day in `timeZone`, so the instant reads as that day there. */
export function zonedCalendarDayNoon(date: string, timeZone: string): Date {
  return wallTimeToInstant(calendarDayAsUtc(date) + MS_PER_DAY / 2, timeZone);
}

/** Instant to store for a day chosen in `timeZone`. Today is stored as now so it is never in the future. */
export function instantForCalendarDay(date: string, timeZone: string, now = new Date()): Date {
  return date === calendarDateString(now, timeZone) ? now : zonedCalendarDayNoon(date, timeZone);
}

export function zonedLocalDateToInstant(date: Date, timeZone: string): Date {
  const wallTime = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds(),
  );
  return wallTimeToInstant(wallTime, timeZone);
}

/** Wall time is held as UTC milliseconds so the device's own calendar never takes part. */
function wallTimeToInstant(wallTime: number, timeZone: string): Date {
  const firstPass = wallTime - timeZoneOffsetMs(new Date(wallTime), timeZone);
  const secondPass = wallTime - timeZoneOffsetMs(new Date(firstPass), timeZone);

  return new Date(secondPass);
}
