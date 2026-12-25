import { describe, expect, it } from "bun:test";
import type { ItemResponse } from "../../src/types";
import { changesPlace, mergeLoadedItems, replaceItem } from "../../src/utils/homeItems";

const item = (id: string, status: ItemResponse["status"]) => ({ id, status }) as ItemResponse;

describe("replaceItem", () => {
  it("swaps only the matching item", () => {
    const other = item("b", "getting_stale");
    const next = replaceItem([item("a", "needs_attention"), other], item("a", "fresh"));

    expect(next).toEqual([item("a", "fresh"), other]);
    expect(next[1]).toBe(other);
  });
});

describe("mergeLoadedItems", () => {
  const current = [item("a", "needs_attention"), item("b", "needs_attention")];

  it("takes what the server has", () => {
    const loaded = [item("b", "fresh"), item("c", "fresh")];
    expect(mergeLoadedItems(current, loaded, new Set())).toEqual(loaded);
  });

  it("keeps a row in its group while it is still sliding away", () => {
    const loaded = [item("a", "fresh"), item("b", "fresh")];
    expect(mergeLoadedItems(current, loaded, new Set(["a"]))).toEqual([
      item("a", "needs_attention"),
      item("b", "fresh"),
    ]);
  });

  it("does not bring back a leaving row the server no longer has", () => {
    expect(mergeLoadedItems(current, [item("b", "fresh")], new Set(["a"]))).toEqual([
      item("b", "fresh"),
    ]);
  });
});

describe("changesPlace", () => {
  const row = (id: string, daysSinceLastTended: number, status: ItemResponse["status"] = "fresh") =>
    ({ id, name: id, type: "want", rhythmDays: 10, status, daysSinceLastTended }) as ItemResponse;

  it("is false when Undo leaves the row where it is", () => {
    expect(changesPlace([row("a", 5), row("b", 0)], row("b", 1))).toBe(false);
  });

  it("is true when the row passes another in its group", () => {
    expect(changesPlace([row("a", 5), row("b", 0)], row("b", 8))).toBe(true);
  });

  it("is true when the row changes group, even at the same index", () => {
    expect(changesPlace([row("a", 0)], row("a", 20, "needs_attention"))).toBe(true);
  });
});
