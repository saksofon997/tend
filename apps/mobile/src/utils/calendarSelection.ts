import { formatCalendarDate } from "@tend/domain";

export interface YearMonth {
  year: number;
  month: number;
}

export function monthOfDate(date: string): YearMonth {
  const [year, month] = date.split("-").map(Number);
  return { year: year ?? 1970, month: month ?? 1 };
}

export function monthKeyOf({ year, month }: YearMonth) {
  return formatCalendarDate(year, month, 1).slice(0, 7);
}

export function isDateInMonth(date: string, month: YearMonth) {
  return date.slice(0, 7) === monthKeyOf(month);
}

export function selectionForMonth(visibleMonth: YearMonth, today: string) {
  return isDateInMonth(today, visibleMonth) ? today : null;
}

export function calendarDayAction({
  date,
  today,
  tended,
  eventCount,
}: {
  date: string;
  today: string;
  tended: boolean;
  eventCount: number;
}): "add" | "remove" | null {
  if (!tended && date <= today) {
    return "add";
  }

  return eventCount > 0 ? "remove" : null;
}
