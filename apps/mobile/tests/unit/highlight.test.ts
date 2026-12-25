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
    const surfaceNow = [
      reminder({ name: "Pet food", status: "getting_stale" }),
      reminder({ name: "Call grandma", type: "want" }),
      reminder({ name: "Bed sheets" }),
    ];

    expect(pickHighlight(surfaceNow, [{ id: "item" }])?.name).toBe("Call grandma");
  });

  it("stays quiet when nothing is past its rhythm", () => {
    const surfaceNow = [reminder({ status: "getting_stale" })];

    expect(pickHighlight(surfaceNow, [{ id: "item" }])).toBeNull();
  });

  it("names only something shown under the selected life area", () => {
    const surfaceNow = [reminder({ itemId: "call" }), reminder({ itemId: "walk" })];

    expect(pickHighlight(surfaceNow, [{ id: "walk" }, { id: "stretch" }])?.itemId).toBe("walk");
  });

  it("stays quiet when the selected life area only holds fresh things", () => {
    expect(pickHighlight([reminder({ itemId: "call" })], [{ id: "stretch" }])).toBeNull();
  });

  it("returns to the first priority overall when everything is shown again", () => {
    const surfaceNow = [reminder({ itemId: "call" }), reminder({ itemId: "walk" })];
    const allItems = [{ id: "walk" }, { id: "stretch" }, { id: "call" }];

    expect(pickHighlight(surfaceNow, allItems)?.itemId).toBe("call");
  });
});
