import { getUserSettings } from "@tend/db";
import type { Database } from "@tend/db";
import { isValidTimeZone } from "@tend/domain";

export async function timezoneForUser(database: Database, userId: string): Promise<string> {
  const settings = await getUserSettings(database, userId);
  return settings?.timezone && isValidTimeZone(settings.timezone) ? settings.timezone : "UTC";
}
