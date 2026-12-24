import { describe, expect, it } from "bun:test";
import { buildReminderCopy } from "@/lib/reminders/reminder-copy";

describe("buildReminderCopy", () => {
  it("uses must-specific copy for musts needing attention", () => {
    const copy = buildReminderCopy({
      name: "Medication",
      type: "must",
      status: "needs_attention",
      daysSinceLastTended: 11,
      emphasis: "strong",
    });

    expect(copy).toBe("Medication is marked as a must and needs attention.");
  });

  it("describes days since last tended for wants", () => {
    const copy = buildReminderCopy({
      name: "Bed sheets",
      type: "want",
      status: "getting_stale",
      daysSinceLastTended: 11,
      emphasis: "normal",
    });

    expect(copy).toBe("Bed sheets was last tended 11 days ago.");
  });

  it("formats Serbian reminder copy", () => {
    const copy = buildReminderCopy(
      {
        name: "Posteljina",
        type: "want",
        status: "getting_stale",
        daysSinceLastTended: 11,
        emphasis: "normal",
      },
      "sr",
    );

    expect(copy).toBe("Posteljina je poslednji put tendovano pre 11 dana.");
  });
});
