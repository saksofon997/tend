import { describe, expect, it } from "bun:test";
import { listView } from "../../src/utils/listView";

describe("listView", () => {
  it("shows a skeleton while the first request is pending", () => {
    expect(listView({ count: 0, error: null, loaded: false })).toEqual({
      showEmpty: false,
      showSkeleton: true,
    });
  });

  it("shows neither an empty prompt nor a skeleton after the first request fails", () => {
    expect(listView({ count: 0, error: "offline", loaded: false })).toEqual({
      showEmpty: false,
      showSkeleton: false,
    });
  });

  it("shows the empty prompt after a successful empty response", () => {
    expect(listView({ count: 0, error: null, loaded: true }).showEmpty).toBe(true);
  });

  it("keeps the empty prompt when a refresh of an empty list fails", () => {
    expect(listView({ count: 0, error: "offline", loaded: true }).showEmpty).toBe(true);
  });
});
