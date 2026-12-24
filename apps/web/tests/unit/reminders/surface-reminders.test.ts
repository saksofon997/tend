import { describe, expect, it } from "bun:test";
import type { ReminderResponse } from "@/lib/reminders/serialize";
import { pickHighlight } from "@/lib/reminders/surface-reminders";

const reminder = (name: string, overrides: Partial<ReminderResponse> = {}): ReminderResponse => ({
  itemId: name,
  name,
  type: "want",
  status: "needs_attention",
  daysSinceLastTended: 10,
  sharedWith: null,
  emphasis: "normal",
  visibility: "now",
  copy: "",
  ...overrides,
});

describe("pickHighlight", () => {
  it("takes the first thing past its rhythm, want or must", () => {
    expect(
      pickHighlight([
        reminder("Pet food", { type: "must", status: "getting_stale" }),
        reminder("Call grandma"),
        reminder("Bed sheets", { type: "must" }),
      ])?.name,
    ).toBe("Call grandma");
  });

  it("stays quiet when nothing is past its rhythm", () => {
    expect(pickHighlight([reminder("Pet food", { status: "getting_stale" })])).toBeNull();
  });
});
