import { describe, expect, it } from "bun:test";
import type { ItemResponse } from "../../src/types";
import { resolveEditDismissal } from "../../src/utils/editDismissal";
import { hasItemFormChanges, itemFormValuesFromItem } from "../../src/utils/itemFormValues";
import { closedItemModals, itemModalReducer } from "../../src/utils/itemModalFlow";

const item = {
  id: "item-1",
  name: "Water plants",
  type: "want",
  rhythmDays: 7,
  lifeArea: null,
  lastTendedAt: "2026-06-10T12:00:00.000Z",
  sharedWith: null,
} as ItemResponse;

const editing = itemModalReducer(itemModalReducer(closedItemModals, { type: "open", item }), {
  type: "edit",
  item,
});

describe("item detail and edit flow", () => {
  it("keeps the same detail item open behind Edit", () => {
    expect(editing.detailItem).toBe(item);
    expect(editing.editingItem).toBe(item);
  });

  it("returns to the untouched detail item on cancel", () => {
    const state = itemModalReducer(editing, { type: "cancelEdit" });

    expect(state).toEqual({ detailItem: item, editingItem: null });
    expect(state.detailItem).toBe(item);
  });

  it("shows the updated item in detail after save", () => {
    const saved = { ...item, name: "Water the fern" };

    expect(itemModalReducer(editing, { type: "saved", item: saved })).toEqual({
      detailItem: saved,
      editingItem: null,
    });
  });

  it("returns to Home after delete", () => {
    expect(itemModalReducer(editing, { type: "deleted" })).toEqual(closedItemModals);
  });
});

describe("leaving Edit", () => {
  const initial = itemFormValuesFromItem(item);

  it("closes at once when nothing changed", () => {
    expect(hasItemFormChanges(initial, { ...initial, name: " Water plants " })).toBe(false);
    expect(resolveEditDismissal({ busy: false, dirty: false })).toBe("close");
  });

  it("notices a change to any field", () => {
    const changes = [
      { name: "Water the fern" },
      { type: "must" as const },
      { rhythmDays: 14 },
      { lifeArea: "home" as const },
      { lastTendedDate: "2026-06-09" },
      { sharedWithEmail: "friend@example.com" },
    ];

    for (const change of changes) {
      expect(hasItemFormChanges(initial, { ...initial, ...change })).toBe(true);
    }
  });

  it("asks before discarding edits", () => {
    expect(resolveEditDismissal({ busy: false, dirty: true })).toBe("confirm");
  });

  it("stays while saving or deleting", () => {
    expect(resolveEditDismissal({ busy: true, dirty: true })).toBe("stay");
    expect(resolveEditDismissal({ busy: true, dirty: false })).toBe("stay");
  });
});
