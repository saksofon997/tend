import { calendarDaysBetween } from "./time";
import type { TendStatus } from "./types";

export interface StatusInput {
  lastTendedAt: Date | null;
  rhythmDays: number;
  now: Date;
  timeZone?: string;
}

export const STATUS_RANK: Record<TendStatus, number> = {
  needs_attention: 0,
  getting_stale: 1,
  fresh: 2,
};

export function stalenessWindowDays(rhythmDays: number): number {
  if (rhythmDays <= 0) {
    return 0;
  }

  return Math.min(7, Math.max(1, Math.ceil(rhythmDays * 0.25)));
}

export function computeStatus({
  lastTendedAt,
  rhythmDays,
  now,
  timeZone,
}: StatusInput): TendStatus {
  if (rhythmDays <= 0) {
    return "needs_attention";
  }

  if (lastTendedAt === null) {
    return "needs_attention";
  }

  const daysSince = calendarDaysBetween(lastTendedAt, now, timeZone);
  if (daysSince < 0) {
    return "fresh";
  }

  const staleStartDay = Math.max(1, rhythmDays - stalenessWindowDays(rhythmDays));

  if (daysSince < staleStartDay) {
    return "fresh";
  }

  if (daysSince <= rhythmDays) {
    return "getting_stale";
  }

  return "needs_attention";
}

export function daysSinceLastTended(
  lastTendedAt: Date | null,
  now: Date,
  timeZone?: string,
): number | null {
  if (lastTendedAt === null) {
    return null;
  }

  return Math.max(0, calendarDaysBetween(lastTendedAt, now, timeZone));
}
