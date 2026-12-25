import { MS_PER_DAY, calendarDateString } from "./time";
import type { LifeArea, TendItemType, TendStatus } from "./types";

export const CHECK_IN_PERIODS = ["week", "month", "ninety", "all"] as const;

export type CheckInPeriod = (typeof CHECK_IN_PERIODS)[number];

const CHECK_IN_PERIOD_DAYS: Record<Exclude<CheckInPeriod, "all">, number> = {
  week: 7,
  month: 30,
  ninety: 90,
};

export function isCheckInPeriod(value: string): value is CheckInPeriod {
  return (CHECK_IN_PERIODS as readonly string[]).includes(value);
}

export function checkInPeriodStart(period: CheckInPeriod, now: Date): Date | null {
  if (period === "all") {
    return null;
  }

  return new Date(now.getTime() - CHECK_IN_PERIOD_DAYS[period] * MS_PER_DAY);
}

export interface CheckInSharedUserInput {
  id?: string;
  displayName: string;
}

export interface CheckInItemInput {
  id: string;
  name: string;
  type: TendItemType;
  status: TendStatus;
  lifeArea?: LifeArea | null;
  sharedWith?: CheckInSharedUserInput | null;
}

export interface CheckInEventInput {
  id: string;
  itemId: string;
  itemName: string;
  tendedAt: Date | string;
}

export interface CheckInItemTally {
  itemId: string;
  itemName: string;
  count: number;
}

export interface CheckInTimeTally {
  tendedAt: Date | string;
  count: number;
}

export interface CheckInTopItem {
  itemId: string;
  name: string;
  count: number;
}

export interface CheckInTopSharedPerson {
  displayName: string;
  count: number;
}

export interface CheckInTopLifeArea {
  lifeArea: LifeArea;
  count: number;
}

export interface CheckInWeekdayCount {
  weekday: number;
  count: number;
}

export interface CheckInAttentionCounts {
  fresh: number;
  gettingStale: number;
  needsAttention: number;
}

export interface CheckInSummary {
  totalTends: number;
  tendedItemCount: number;
  careDays: number;
  activeItemCount: number;
  sharedItemCount: number;
  mostTendedItem: CheckInTopItem | null;
  mostTendedWith: CheckInTopSharedPerson | null;
  mostTendedLifeArea: CheckInTopLifeArea | null;
  mostActiveWeekday: CheckInWeekdayCount | null;
  weekdayCounts: CheckInWeekdayCount[];
  attentionCounts: CheckInAttentionCounts;
}

const WEEKDAY_COUNT_TEMPLATE: CheckInWeekdayCount[] = [
  { weekday: 0, count: 0 },
  { weekday: 1, count: 0 },
  { weekday: 2, count: 0 },
  { weekday: 3, count: 0 },
  { weekday: 4, count: 0 },
  { weekday: 5, count: 0 },
  { weekday: 6, count: 0 },
];

export function buildCheckInSummary(
  items: CheckInItemInput[],
  events: CheckInEventInput[],
  timeZone = "UTC",
): CheckInSummary {
  const itemTallies = new Map<string, CheckInItemTally>();

  for (const { itemId, itemName } of events) {
    const count = (itemTallies.get(itemId)?.count ?? 0) + 1;
    itemTallies.set(itemId, { itemId, itemName, count });
  }

  return summarizeCheckInTallies(
    items,
    [...itemTallies.values()],
    events.map(({ tendedAt }) => ({ tendedAt, count: 1 })),
    timeZone,
  );
}

/** Ties go to the earliest entry in `itemTallies`, so pass the most recently tended item first. */
export function summarizeCheckInTallies(
  items: CheckInItemInput[],
  itemTallies: CheckInItemTally[],
  timeTallies: CheckInTimeTally[],
  timeZone = "UTC",
): CheckInSummary {
  const itemById = new Map(items.map((item) => [item.id, item]));
  const topItems: CheckInTopItem[] = [];
  const sharedCounts = new Map<string, CheckInTopSharedPerson>();
  const lifeAreaCounts = new Map<LifeArea, CheckInTopLifeArea>();
  const weekdayCounts = WEEKDAY_COUNT_TEMPLATE.map((entry) => ({ ...entry }));
  const careDays = new Set<string>();

  for (const { itemId, itemName, count } of itemTallies) {
    const item = itemById.get(itemId);
    topItems.push({ itemId, name: item?.name ?? itemName, count });

    if (item?.sharedWith) {
      const { id, displayName } = item.sharedWith;
      const key = id ?? displayName;
      sharedCounts.set(key, {
        displayName,
        count: (sharedCounts.get(key)?.count ?? 0) + count,
      });
    }

    if (item?.lifeArea) {
      const { lifeArea } = item;
      lifeAreaCounts.set(lifeArea, {
        lifeArea,
        count: (lifeAreaCounts.get(lifeArea)?.count ?? 0) + count,
      });
    }
  }

  for (const { tendedAt, count } of timeTallies) {
    const instant = new Date(tendedAt);
    if (!Number.isNaN(instant.getTime())) {
      const date = calendarDateString(instant, timeZone);
      careDays.add(date);
      weekdayCounts[new Date(`${date}T00:00:00.000Z`).getUTCDay()].count += count;
    }
  }

  return {
    totalTends: itemTallies.reduce((total, { count }) => total + count, 0),
    tendedItemCount: itemTallies.length,
    careDays: careDays.size,
    activeItemCount: items.length,
    sharedItemCount: items.filter((item) => item.sharedWith).length,
    mostTendedItem: topByCount(topItems),
    mostTendedWith: topByCount([...sharedCounts.values()]),
    mostTendedLifeArea: topByCount([...lifeAreaCounts.values()]),
    mostActiveWeekday: topByCount(weekdayCounts.filter((entry) => entry.count > 0)),
    weekdayCounts,
    attentionCounts: {
      fresh: items.filter((item) => item.status === "fresh").length,
      gettingStale: items.filter((item) => item.status === "getting_stale").length,
      needsAttention: items.filter((item) => item.status === "needs_attention").length,
    },
  };
}

function topByCount<T extends { count: number }>(entries: T[]): T | null {
  return entries.reduce<T | null>((top, entry) => {
    if (!top || entry.count > top.count) {
      return entry;
    }

    return top;
  }, null);
}
