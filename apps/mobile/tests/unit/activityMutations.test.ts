import { describe, expect, it } from "bun:test";
import "../helpers/nativeModuleMocks";
import { createActivityLoader } from "@hooks/useActivityEvents";
import type { ActivityListParams } from "@utils/activitySearch";
import type { ActivityEntryResponse } from "../../src/types";

const thisWeek: ActivityListParams = { from: "2026-06-21", to: "2026-06-27", limit: 2 };
const lastMonth = "2026-05-15T12:00:00.000Z";

function activityEvent(id: string, day: number): ActivityEntryResponse {
  const tendedAt = `2026-06-${day}T12:00:00.000Z`;
  return {
    id,
    itemId: `item-${id}`,
    itemName: id,
    itemType: "must",
    tendedAt,
    createdAt: tendedAt,
  };
}

function harness(stored: ActivityEntryResponse[]) {
  let rows = [...stored];
  let failure: Error | null = null;
  const state = { error: null as string | null, events: [] as ActivityEntryResponse[] };
  const api = {
    listActivity: async ({ from = "", to = "9999", limit = 100 }: ActivityListParams = {}) => {
      if (failure) {
        throw failure;
      }
      const events = rows
        .filter((row) => row.tendedAt.slice(0, 10) >= from && row.tendedAt.slice(0, 10) <= to)
        .sort((a, b) => b.tendedAt.localeCompare(a.tendedAt))
        .slice(0, limit);
      return { events };
    },
    deleteActivity: async (eventId: string) => {
      rows = rows.filter((row) => row.id !== eventId);
      return { ok: true as const };
    },
    updateActivity: async (eventId: string, tendedAt: string) => {
      const row = rows.find((candidate) => candidate.id === eventId);
      if (!row) {
        throw new Error("missing");
      }
      rows = rows.map((candidate) => (candidate === row ? { ...row, tendedAt } : candidate));
      return {
        event: { id: row.id, itemId: row.itemId, tendedAt, createdAt: row.createdAt },
        item: { name: row.itemName, type: row.itemType },
      };
    },
  };
  const loader = createActivityLoader({
    setError: (error) => {
      state.error = error;
    },
    setEvents: (next) => {
      state.events = typeof next === "function" ? next(state.events) : next;
    },
    setLoading: () => {},
  });

  return {
    api: api as unknown as Parameters<typeof loader.updateEvent>[0] &
      Parameters<typeof loader.deleteEvent>[0] &
      Parameters<typeof loader.load>[0],
    failListing: () => {
      failure = new Error("offline");
    },
    ids: () => state.events.map((event) => event.id),
    loader,
    state,
  };
}

const threeThisWeek = [activityEvent("a", 24), activityEvent("b", 23), activityEvent("c", 22)];

describe("activity changes under active filters", () => {
  it("drops a row moved outside the date range and refills the window", async () => {
    const { api, ids, loader } = harness(threeThisWeek);
    await loader.load(api, thisWeek);

    await loader.updateEvent(api, "a", lastMonth);

    expect(ids()).toEqual(["b", "c"]);
  });

  it("leaves no rows when the only match moves outside the date range", async () => {
    const { api, ids, loader } = harness([activityEvent("a", 24)]);
    await loader.load(api, thisWeek);

    await loader.updateEvent(api, "a", lastMonth);

    expect(ids()).toEqual([]);
  });

  it("refills the window after a row is deleted", async () => {
    const { api, ids, loader } = harness(threeThisWeek);
    await loader.load(api, thisWeek);

    await loader.deleteEvent(api, "a");

    expect(ids()).toEqual(["b", "c"]);
  });

  it("reloads with the filters chosen while the change was saving", async () => {
    const { api, ids, loader } = harness(threeThisWeek);
    await loader.load(api, thisWeek);

    const saving = loader.updateEvent(api, "a", lastMonth);
    loader.cancel();
    await loader.load(api, { to: "2026-05-31" });
    await saving;

    expect(ids()).toEqual(["a"]);
  });

  it("keeps the saved change and reports the failure when the reload fails", async () => {
    const { api, failListing, ids, loader, state } = harness(threeThisWeek);
    await loader.load(api, thisWeek);
    failListing();

    await loader.deleteEvent(api, "a");

    expect(ids()).toEqual(["b"]);
    expect(state.error).toBe("offline");
  });

  it("does not reload after the screen is closed", async () => {
    const { api, ids, loader } = harness(threeThisWeek);
    await loader.load(api, thisWeek);

    const deleting = loader.deleteEvent(api, "a");
    loader.cancel();
    await deleting;

    expect(ids()).toEqual(["b"]);
  });
});
