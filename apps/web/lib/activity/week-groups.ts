import type { ActivityEntryResponse } from "@/lib/activity/serialize";
import { formatDatePickerLabel } from "@/lib/design/relative-time";
import type { Locale } from "@/lib/i18n/dictionaries";
import { calendarDateString, calendarWeekStart, shiftCalendarDate } from "@tend/domain";

export interface ActivityWeekGroup {
  key: string;
  label: string;
  entries: ActivityEntryResponse[];
}

export function formatActivityWeekLabel(
  weekStart: Date,
  now = new Date(),
  locale: Locale = "en",
  timeZone?: string,
): string {
  return weekLabel(
    calendarDateString(weekStart, timeZone),
    calendarDateString(now, timeZone),
    locale,
  );
}

function weekLabel(weekStart: string, today: string, locale: Locale): string {
  const currentWeekStart = calendarWeekStart(today);

  if (weekStart === currentWeekStart) {
    return locale === "sr" ? "Ove nedelje" : "This week";
  }

  if (weekStart === shiftCalendarDate(currentWeekStart, -7)) {
    return locale === "sr" ? "Prošle nedelje" : "Last week";
  }

  const date = formatDatePickerLabel(weekStart, locale);
  return locale === "sr" ? `Nedelja od ${date}` : `Week of ${date}`;
}

export function groupActivityEntriesByWeek(
  entries: ActivityEntryResponse[],
  now = new Date(),
  locale: Locale = "en",
  timeZone?: string,
): ActivityWeekGroup[] {
  const today = calendarDateString(now, timeZone);
  const groups = new Map<string, ActivityWeekGroup>();
  const sortedEntries = [...entries].sort(
    (a, b) => new Date(b.tendedAt).getTime() - new Date(a.tendedAt).getTime(),
  );

  for (const entry of sortedEntries) {
    const key = calendarWeekStart(calendarDateString(new Date(entry.tendedAt), timeZone));
    const existing = groups.get(key);

    if (existing) {
      existing.entries.push(entry);
      continue;
    }

    groups.set(key, {
      key,
      label: weekLabel(key, today, locale),
      entries: [entry],
    });
  }

  return Array.from(groups.values());
}
