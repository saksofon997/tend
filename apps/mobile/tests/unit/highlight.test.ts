import { describe, expect, it } from "bun:test";
import type { ReminderResponse } from "../../src/types";
import { pickHighlight } from "../../src/utils/highlight";

function reminder(overrides: Partial<ReminderResponse>): ReminderResponse {
  return {
    itemId: "item",
    name: "Item",
    type: "must",
    status: "needs_attention",
    daysSinceLastTended: 10,
    sharedWith: null,
    emphasis: "strong",
    visibility: "now",
    copy: "Item needs attention.",
    ...overrides,
  };
}

describe("pickHighlight", () => {
  it("takes the first thing past its rhythm, want or must", () => {
    expect(
      pickHighlight([
        reminder({ name: "Pet food", status: "getting_stale" }),
        reminder({ name: "Call grandma", type: "want" }),
        reminder({ name: "Bed sheets" }),
      ])?.name,
    ).toBe("Call grandma");
  });

  it("stays quiet when nothing is past its rhythm", () => {
    expect(pickHighlight([reminder({ status: "getting_stale" })])).toBeNull();
  });
});
