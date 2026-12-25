import { describe, expect, it } from "bun:test";
import "../helpers/nativeModuleMocks";
import { createActivityLoader } from "@hooks/useActivityEvents";
import type { ActivityListParams } from "@utils/activitySearch";
import type { ActivityEntryResponse } from "../../src/types";

function activityEvent(id: string): ActivityEntryResponse {
  return {
    id,
    itemId: `item-${id}`,
    itemName: id,
    itemType: "must",
    tendedAt: "2026-06-01T12:00:00.000Z",
    createdAt: "2026-06-01T12:00:00.000Z",
  };
}

function harness() {
  const state = { error: null as string | null, events: [] as string[], loading: true };
  const requests = new Map<
    string,
    { resolve: (ids: string[]) => void; reject: (error: Error) => void }
  >();
  const api = {
    listActivity: (filters: ActivityListParams = {}) =>
      new Promise<{ events: ActivityEntryResponse[] }>((resolve, reject) => {
        requests.set(filters.q ?? "", {
          resolve: (ids) => resolve({ events: ids.map(activityEvent) }),
          reject,
        });
      }),
  };
  const loader = createActivityLoader({
    setError: (error) => {
      state.error = error;
    },
    setEvents: (events) => {
      state.events = events.map((event) => event.id);
    },
    setLoading: (loading) => {
      state.loading = loading;
    },
  });

  return {
    cancel: loader.cancel,
    load: (q: string) => loader.load(api, { q }),
    request: (q: string) => {
      const request = requests.get(q);
      if (!request) {
        throw new Error(`No request for ${q}`);
      }
      return request;
    },
    state,
  };
}

describe("activity search loading", () => {
  it("does not replace newer results when an older search returns last", async () => {
    const { load, request, state } = harness();
    const first = load("a");
    const second = load("b");

    request("b").resolve(["b"]);
    await second;
    request("a").resolve(["a"]);
    await first;

    expect(state).toEqual({ error: null, events: ["b"], loading: false });
  });

  it("keeps only the last of several filter changes completing in reverse order", async () => {
    const { load, request, state } = harness();
    const searches = ["a", "b", "c"].map(load);

    for (const q of ["c", "b", "a"]) {
      request(q).resolve([q]);
    }
    await Promise.all(searches);

    expect(state.events).toEqual(["c"]);
  });

  it("does not show the failure of an older search over newer results", async () => {
    const { load, request, state } = harness();
    const first = load("a");
    const second = load("b");

    request("b").resolve(["b"]);
    await second;
    request("a").reject(new Error("offline"));
    await first;

    expect(state).toEqual({ error: null, events: ["b"], loading: false });
  });

  it("stays loading when an older search settles before the latest one", async () => {
    const { load, request, state } = harness();
    const first = load("a");
    const second = load("b");

    request("a").resolve(["a"]);
    await first;

    expect(state).toEqual({ error: null, events: [], loading: true });

    request("b").resolve(["b"]);
    await second;

    expect(state).toEqual({ error: null, events: ["b"], loading: false });
  });

  it("shows the failure of the latest search", async () => {
    const { load, request, state } = harness();
    const search = load("a");

    request("a").reject(new Error("offline"));
    await search;

    expect(state.error).toBe("offline");
    expect(state.loading).toBe(false);
  });

  it("writes nothing after the search is cancelled", async () => {
    const { cancel, load, request, state } = harness();
    const search = load("a");

    cancel();
    request("a").resolve(["a"]);
    await search;

    expect(state).toEqual({ error: null, events: [], loading: true });
  });
});
