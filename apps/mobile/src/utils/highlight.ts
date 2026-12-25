import type { ItemResponse, ReminderResponse } from "@/types";

/** The one thing worth naming under the greeting. The API already returns them in priority order. */
export function pickHighlight(surfaceNow: ReminderResponse[]): ReminderResponse | null {
  return surfaceNow.find((reminder) => reminder.status === "needs_attention") ?? null;
}

/** Reminders refresh on their own schedule, so one can outlive its item or a tend that just happened. */
export function findSuggestedItem(
  highlight: ReminderResponse | null,
  items: ItemResponse[],
): ItemResponse | null {
  const item = items.find((candidate) => candidate.id === highlight?.itemId);
  return item && item.status !== "fresh" ? item : null;
}
