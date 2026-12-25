import { describe, expect, it } from "bun:test";
import type { ReminderResponse } from "../../src/types";
import { findSuggestedItem, pickHighlight } from "../../src/utils/highlight";
import { itemFixture } from "../helpers/items";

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

describe("findSuggestedItem", () => {
  const items = [itemFixture({ id: "walk" }), itemFixture({ id: "grandma" })];

  it("finds the item the reminder names", () => {
    expect(findSuggestedItem(reminder({ itemId: "grandma" }), items)).toBe(items[1]);
  });

  it("drops a reminder whose item is not on Home", () => {
    expect(findSuggestedItem(reminder({ itemId: "gone" }), items)).toBeNull();
  });

  it("drops a reminder for something just tended", () => {
    const tended = [itemFixture({ id: "walk", status: "fresh" })];
    expect(findSuggestedItem(reminder({ itemId: "walk" }), tended)).toBeNull();
  });

  it("suggests nothing without a reminder", () => {
    expect(findSuggestedItem(null, items)).toBeNull();
  });
});
