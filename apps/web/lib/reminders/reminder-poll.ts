import type { ReminderResponse, RemindersApiResponse } from "@/lib/reminders/serialize";
import { pickHighlight } from "@/lib/reminders/surface-reminders";

export function createReminderPoll(
  apply: (highlight: ReminderResponse | null) => void,
  request: () => Promise<Response> = () => fetch("/api/v1/reminders"),
) {
  let latestPoll = 0;
  let surfaceNow: ReminderResponse[] = [];

  function publish(next: ReminderResponse[]) {
    apply(pickHighlight(next));
    surfaceNow = next;
  }

  async function poll(): Promise<void> {
    const current = ++latestPoll;

    try {
      const response = await request();

      if (!response.ok) {
        return;
      }

      const body = (await response.json()) as RemindersApiResponse;

      if (current === latestPoll) {
        publish(body.surfaceNow);
      }
    } catch {
      // The next poll retries; Home works without a suggestion.
    }
  }

  /** For a tend or undo: what was loaded or requested before it no longer describes the item. */
  function itemChanged(itemId: string): Promise<void> {
    publish(surfaceNow.filter((reminder) => reminder.itemId !== itemId));
    return poll();
  }

  return { poll, itemChanged };
}
