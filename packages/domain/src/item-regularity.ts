import { calendarDateString, calendarDaysBetween } from "./time";

export interface ItemRegularityEvent {
  tendedAt: Date | string;
}

export interface ItemRegularity {
  tendedDates: string[];
  tendedDayCount: number;
  tendedDaysThisMonth: number;
  typicalGapDays: number | null;
}

function eventInstant(value: Date | string): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function median(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }

  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[middle] ?? null;
  }

  const lower = sorted[middle - 1];
  const upper = sorted[middle];
  if (lower === undefined || upper === undefined) {
    return null;
  }

  return Math.round((lower + upper) / 2);
}

export function buildItemRegularity(
  events: ItemRegularityEvent[],
  now: Date,
  timeZone?: string,
): ItemRegularity {
  const zone = timeZone ?? "UTC";
  const tendedDates = [
    ...new Set(
      events.flatMap((event) => {
        const instant = eventInstant(event.tendedAt);
        return instant ? [calendarDateString(instant, zone)] : [];
      }),
    ),
  ].sort();

  const monthPrefix = calendarDateString(now, zone).slice(0, 7);
  const gaps: number[] = [];

  for (let index = 1; index < tendedDates.length; index += 1) {
    const previous = tendedDates[index - 1];
    const current = tendedDates[index];
    if (!previous || !current) {
      continue;
    }

    gaps.push(
      calendarDaysBetween(
        new Date(`${previous}T12:00:00.000Z`),
        new Date(`${current}T12:00:00.000Z`),
      ),
    );
  }

  return {
    tendedDates,
    tendedDayCount: tendedDates.length,
    tendedDaysThisMonth: tendedDates.filter((date) => date.startsWith(monthPrefix)).length,
    typicalGapDays: median(gaps),
  };
}
