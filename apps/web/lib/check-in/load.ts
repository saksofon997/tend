import { serializeItem } from "@/lib/items/serialize";
import { getSharedUserMapForItems, sharedUserForItem } from "@/lib/items/sharing";
import { timezoneForUser } from "@/lib/users/timezone";
import type { Database } from "@tend/db";
import { listItemsForUser, tallyTendsByDayForUser, tallyTendsByItemForUser } from "@tend/db";
import { checkInPeriodStart, summarizeCheckInTallies } from "@tend/domain";
import type { CheckInPeriod, CheckInSummary } from "@tend/domain";

export async function loadCheckInSummary(
  database: Database,
  userId: string,
  period: CheckInPeriod,
  now = new Date(),
): Promise<CheckInSummary> {
  const from = checkInPeriodStart(period, now) ?? undefined;
  const timeZone = await timezoneForUser(database, userId);
  const [items, itemTallies, dayTallies] = await Promise.all([
    listItemsForUser(database, userId, {}),
    tallyTendsByItemForUser(database, userId, from),
    tallyTendsByDayForUser(database, userId, timeZone, from),
  ]);
  const sharedUserMap = await getSharedUserMapForItems(database, userId, items);
  const serializedItems = items.map((item) =>
    serializeItem(item, now, sharedUserForItem(item, userId, sharedUserMap), userId, timeZone),
  );

  return summarizeCheckInTallies(serializedItems, itemTallies, dayTallies);
}
