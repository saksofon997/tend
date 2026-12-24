import type { ReminderResponse } from "@/lib/reminders/serialize";

/** The one thing worth naming under the greeting. The API already returns them in priority order. */
export function pickHighlight(surfaceNow: ReminderResponse[]): ReminderResponse | null {
  return surfaceNow.find((reminder) => reminder.status === "needs_attention") ?? null;
}
