import { describe, expect, it } from "bun:test";
import type { ItemResponse } from "../../src/types";
import { isHomeEmpty, loadHomeItems } from "../../src/utils/homeItemsLoad";
import { itemFixture } from "../helpers/items";

function createHome() {
  const state = { error: null as string | null, items: [] as ItemResponse[], loading: false };
  const load = (listItems: () => Promise<{ items: ItemResponse[] }>) =>
    loadHomeItems(listItems, () => "Could not load", {
      setError: (error) => {
        state.error = error;
      },
      setItems: (items) => {
        state.items = items;
      },
    });
  return { load, state };
}

const failing = async () => {
  throw new Error("offline");
};

describe("loadHomeItems", () => {
  it("does not call Home empty while retrying after a failed load", async () => {
    const { load, state } = createHome();
    await load(failing);
    expect(isHomeEmpty(state)).toBe(false);

    let finish = (_body: { items: ItemResponse[] }) => {};
    const retry = load(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    expect(state.error).toBe("Could not load");
    expect(isHomeEmpty(state)).toBe(false);

    finish({ items: [] });
    await retry;
    expect(state.error).toBeNull();
    expect(isHomeEmpty(state)).toBe(true);
  });

  it("keeps the items already shown when a refresh fails", async () => {
    const { load, state } = createHome();
    const items = [itemFixture()];
    await load(async () => ({ items }));
    await load(failing);

    expect(state.items).toBe(items);
    expect(state.error).toBe("Could not load");
  });
});

describe("isHomeEmpty", () => {
  it("waits for the first load", () => {
    expect(isHomeEmpty({ error: null, items: [], loading: true })).toBe(false);
  });

  it("is not empty with items", () => {
    expect(isHomeEmpty({ error: null, items: [itemFixture()], loading: false })).toBe(false);
  });
});
