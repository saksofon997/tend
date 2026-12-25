import { describe, expect, it } from "bun:test";
import { createReminderPoll } from "@/lib/reminders/reminder-poll";
import type { ReminderResponse } from "@/lib/reminders/serialize";

const reminder = (itemId: string): ReminderResponse => ({
  itemId,
  name: itemId,
  type: "must",
  status: "needs_attention",
  daysSinceLastTended: 20,
  sharedWith: null,
  emphasis: "normal",
  visibility: "now",
  copy: "",
});

const loaded = (...itemIds: string[]) =>
  Response.json({ surfaceNow: itemIds.map((itemId) => reminder(itemId)) });

function setup() {
  const pending: Array<{
    resolve: (response: Response) => void;
    reject: (error: Error) => void;
  }> = [];
  const shown: Array<string | null> = [];
  const reminderPoll = createReminderPoll(
    (highlight) => shown.push(highlight?.itemId ?? null),
    () => new Promise<Response>((resolve, reject) => pending.push({ resolve, reject })),
  );

  async function settle(run: Promise<void>, response: Response | Error) {
    const request = pending.at(-1);
    if (response instanceof Error) {
      request?.reject(response);
    } else {
      request?.resolve(response);
    }
    await run;
  }

  return { reminderPoll, pending, shown, settle };
}

const failures: Array<[string, () => Response | Error]> = [
  ["the network drops", () => new TypeError("Failed to fetch")],
  ["the body is not JSON", () => new Response("<html>")],
  ["the body has the wrong shape", () => Response.json({})],
  ["the server errors", () => new Response(null, { status: 500 })],
];

describe("createReminderPoll", () => {
  for (const [name, failure] of failures) {
    it(`drops a tended suggestion when ${name}, then recovers`, async () => {
      const { reminderPoll, shown, settle } = setup();
      await settle(reminderPoll.poll(), loaded("sheets"));

      await settle(reminderPoll.itemChanged("sheets"), failure());
      expect(shown.at(-1)).toBeNull();

      await settle(reminderPoll.poll(), loaded("plants"));
      expect(shown.at(-1)).toBe("plants");
    });
  }

  it("keeps an unrelated suggestion through a failed poll", async () => {
    const { reminderPoll, shown, settle } = setup();
    await settle(reminderPoll.poll(), loaded("sheets"));

    await settle(reminderPoll.itemChanged("plants"), new TypeError("Failed to fetch"));

    expect(shown.at(-1)).toBe("sheets");
  });

  it("ignores an earlier poll that answers after a newer one", async () => {
    const { reminderPoll, pending, shown, settle } = setup();
    const slow = reminderPoll.poll();
    await settle(reminderPoll.poll(), loaded("plants"));

    pending[0]?.resolve(loaded("sheets"));
    await slow;

    expect(shown).toEqual(["plants"]);
  });

  it("does not bring back a tended suggestion from a poll sent before the tend", async () => {
    const { reminderPoll, pending, shown, settle } = setup();
    await settle(reminderPoll.poll(), loaded("sheets"));
    const slow = reminderPoll.poll();
    await settle(reminderPoll.itemChanged("sheets"), new TypeError("Failed to fetch"));

    pending[1]?.resolve(loaded("sheets"));
    await slow;

    expect(shown.at(-1)).toBeNull();
  });
});
