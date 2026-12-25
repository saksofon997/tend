import { describe, expect, it } from "bun:test";
import { setLocale, t } from "../../src/i18n";
import type { ItemResponse } from "../../src/types";
import {
  type Arrival,
  createAnnounceOnce,
  resolveArrival,
  saveNewCare,
  softenHighlight,
} from "../../src/utils/arrival";

function item(id: string, patch: Partial<ItemResponse> = {}) {
  return { id, name: "Water plants", lifeArea: "health", ...patch } as ItemResponse;
}

const arrival = { itemId: "new", name: "Water plants" };
const loaded = { loading: false, filter: null };

describe("showing newly added care", () => {
  it("finds the saved item by id among duplicate names", () => {
    const added = item("new", { status: "fresh" });
    const items = [item("old", { status: "needs_attention" }), added];

    expect(resolveArrival(arrival, { ...loaded, items })).toEqual({ kind: "reveal", item: added });
  });

  it("waits while loading, or while a failed refresh has not returned the item", () => {
    const items = [item("new")];

    expect(resolveArrival(arrival, { ...loaded, loading: true, items }).kind).toBe("wait");
    expect(resolveArrival(arrival, { ...loaded, items: [item("old")] }).kind).toBe("wait");
    expect(resolveArrival(arrival, { ...loaded, items }).kind).toBe("reveal");
  });

  it("does not reveal again on refresh once the arrival is cleared", () => {
    expect(resolveArrival(null, { ...loaded, items: [item("new")] }).kind).toBe("wait");
  });

  it("asks before showing care the area filter hides", () => {
    const items = [item("new")];

    expect(resolveArrival(arrival, { ...loaded, filter: "pets", items }).kind).toBe("hidden");
    expect(resolveArrival(arrival, { ...loaded, filter: "health", items }).kind).toBe("reveal");
  });

  it("announces each arrival once", () => {
    const spoken: string[] = [];
    const announceOnce = createAnnounceOnce((message) => spoken.push(message));

    announceOnce("new", "hidden");
    announceOnce("new", "revealed");
    announceOnce("next", "next");

    expect(spoken).toEqual(["hidden", "next"]);
  });

  it("hands over the saved id", async () => {
    const arrivals: Arrival[] = [];

    await saveNewCare(
      async () => ({ item: item("new") }),
      (saved) => arrivals.push(saved),
    );

    expect(arrivals).toEqual([arrival]);
  });

  it("hands over nothing when the save fails", async () => {
    const arrivals: Arrival[] = [];

    await expect(
      saveNewCare(
        async () => {
          throw new Error("offline");
        },
        (saved) => arrivals.push(saved),
      ),
    ).rejects.toThrow("offline");
    expect(arrivals).toEqual([]);
  });

  it("has English and Serbian copy", () => {
    for (const locale of ["en", "sr"] as const) {
      setLocale(locale);
      const message = t("items.add.arrived", { section: "S", name: "N" });
      expect(message).toContain(
        locale === "en" ? "Added “N” to S." : "Dodato: „N“, u odeljku „S“.",
      );
    }
    setLocale("en");
  });
});

describe("sage highlight", () => {
  function harness() {
    const values: number[] = [];
    let end: (result: { finished: boolean }) => void = () => undefined;
    let settled = 0;
    const stop = softenHighlight(
      { setValue: (value) => values.push(value) },
      {
        start: (onEnd) => {
          end = onEnd;
        },
        stop: () => end({ finished: false }),
      },
      () => {
        settled += 1;
      },
    );

    return { values, stop, finish: () => end({ finished: true }), settled: () => settled };
  }

  it("settles after the fade finishes", () => {
    const fade = harness();

    fade.finish();

    expect(fade.values).toEqual([1]);
    expect(fade.settled()).toBe(1);
  });

  it("goes straight to paper when interrupted", () => {
    const fade = harness();

    fade.stop();

    expect(fade.values).toEqual([1, 0]);
    expect(fade.settled()).toBe(0);
  });
});
