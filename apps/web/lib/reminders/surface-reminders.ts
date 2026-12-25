import type { ReminderResponse } from "@/lib/reminders/serialize";

/** The one thing worth naming under the greeting. The API already returns them in priority order. */
export function pickHighlight(
  surfaceNow: ReminderResponse[],
  visibleItems: Array<{ id: string }>,
): ReminderResponse | null {
  const visibleIds = new Set(visibleItems.map((item) => item.id));

  return (
    surfaceNow.find(
      (reminder) => reminder.status === "needs_attention" && visibleIds.has(reminder.itemId),
    ) ?? null
  );
}
