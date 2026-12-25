import { encodeActivityCursor } from "@/lib/activity/cursor";
import { ACTIVITY_PAGE_SIZE } from "@/lib/activity/page-size";
import { type ActivityEntryResponse, serializeActivityEntry } from "@/lib/activity/serialize";
import {
  type ActivityEventFilter,
  type ActivityEventPosition,
  type Database,
  listRecentEventsForUser,
} from "@tend/db";

export interface ActivityPageResponse {
  events: ActivityEntryResponse[];
  nextCursor: string | null;
}

interface ActivityPageOptions {
  limit?: number;
  filter?: ActivityEventFilter;
  after?: ActivityEventPosition;
}

export async function loadActivityPage(
  database: Database,
  userId: string,
  { limit = ACTIVITY_PAGE_SIZE, filter, after }: ActivityPageOptions = {},
): Promise<ActivityPageResponse> {
  const rows = await listRecentEventsForUser(database, userId, limit + 1, filter, after);
  const pageRows = rows.slice(0, limit);
  const lastRow = pageRows.at(-1);

  return {
    events: pageRows.map(serializeActivityEntry),
    nextCursor: rows.length > limit && lastRow ? encodeActivityCursor(lastRow.event) : null,
  };
}
