import { compareForHome } from "./home-list";
import { computeStatus, daysSinceLastTended } from "./status";
import type { TendItemInput, TendStatus } from "./types";

export interface SortedTendItem extends TendItemInput {
  daysSinceLastTended: number | null;
  status: TendStatus;
}

export function sortForAttention(
  items: TendItemInput[],
  now: Date,
  timeZone?: string,
): SortedTendItem[] {
  return items
    .filter((item) => !item.archivedAt)
    .map((item) => ({
      ...item,
      daysSinceLastTended: daysSinceLastTended(item.lastTendedAt, now, timeZone),
      status: computeStatus({
        lastTendedAt: item.lastTendedAt,
        rhythmDays: item.rhythmDays,
        now,
        timeZone,
      }),
    }))
    .sort(compareForHome);
}

export function groupForAttention(items: TendItemInput[], now: Date, timeZone?: string) {
  const sorted = sortForAttention(items, now, timeZone);

  return {
    needsAttention: sorted.filter((item) => item.status === "needs_attention"),
    gettingStale: sorted.filter((item) => item.status === "getting_stale"),
    lookingGood: sorted.filter((item) => item.status === "fresh"),
  };
}
