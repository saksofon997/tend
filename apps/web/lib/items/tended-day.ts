import { instantForCalendarDay, isCalendarDate } from "@tend/domain";
import { z } from "zod";

export const calendarDaySchema = z
  .string()
  .refine((value) => isCalendarDate(value), "Use a real YYYY-MM-DD calendar date");

/** Reads a chosen day in the account's saved zone, so a client holding a stale zone cannot shift it. */
export function tendedInstant<T>(
  day: string | undefined,
  instant: T,
  timeZone: string,
  now: Date,
): Date | T {
  return day ? instantForCalendarDay(day, timeZone, now) : instant;
}
