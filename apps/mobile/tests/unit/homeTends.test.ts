import { describe, expect, it } from "bun:test";
import { ApiError } from "../../src/services/apiError";
import type { ItemResponse, TendEventResponse } from "../../src/types";
import {
  isTendPending,
  removeTend,
  sendTend,
  undoableAfterFailure,
} from "../../src/utils/homeTends";

const item = { id: "a" } as ItemResponse;
const saved = { item, event: { id: "e1" } as TendEventResponse };

function fakeApi() {
  const requests: Array<PromiseWithResolvers<typeof saved>> = [];
  return {
    requests,
    tendItem: () => {
      const request = Promise.withResolvers<typeof saved>();
      requests.push(request);
      return request.promise;
    },
  };
}

describe("sendTend", () => {
  it("sends once while the first save is still out", async () => {
    const api = fakeApi();
    const first = sendTend(api, "a");
    const second = sendTend(api, "a");

    expect(api.requests).toHaveLength(1);
    expect(isTendPending(api, "a")).toBe(true);
    expect(isTendPending(api, "b")).toBe(false);

    api.requests[0].resolve(saved);
    expect(await Promise.all([first, second])).toEqual([saved, saved]);
    expect(isTendPending(api, "a")).toBe(false);
  });

  it("can send again after a failure", async () => {
    const api = fakeApi();
    const failed = sendTend(api, "a");
    api.requests[0].reject(new Error("offline"));
    await expect(failed).rejects.toThrow("offline");

    void sendTend(api, "a");
    expect(api.requests).toHaveLength(2);
  });
});

describe("removeTend", () => {
  it("returns the item as it was before the tend", async () => {
    expect(await removeTend({ deleteActivity: async () => ({ item }) }, "e1")).toBe(item);
  });

  it("treats an already removed tend as undone", async () => {
    const deleteActivity = () => Promise.reject(new ApiError("Event not found", 404));
    expect(await removeTend({ deleteActivity }, "e1")).toBeNull();
  });

  it("passes on any other failure", async () => {
    const deleteActivity = () => Promise.reject(new ApiError("offline", 0));
    await expect(removeTend({ deleteActivity }, "e1")).rejects.toThrow("offline");
  });
});

describe("undoableAfterFailure", () => {
  const failed = { eventId: "e1", name: "Call grandma" };
  const newer = { eventId: "e2", name: "Stretch" };

  it("offers the failed Undo again with fresh time", () => {
    expect(undoableAfterFailure(null, failed)).toEqual(failed);
    expect(undoableAfterFailure(failed, failed)).toEqual(failed);
    expect(undoableAfterFailure(failed, failed)).not.toBe(failed);
  });

  it("leaves a newer tend in place", () => {
    expect(undoableAfterFailure(newer, failed)).toBe(newer);
  });
});
