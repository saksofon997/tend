import { describe, expect, it } from "bun:test";
import { SWIPE_COMMIT_PX, isSwipe, startsAtScreenEdge, swipeProgress } from "@/lib/design/swipe";

describe("swipe gesture", () => {
  it("leaves scrolling alone", () => {
    expect(isSwipe(30, 40)).toBe(false);
    expect(isSwipe(6, 0)).toBe(false);
    expect(isSwipe(-30, 5)).toBe(true);
  });

  it("commits at the threshold in either direction", () => {
    expect(swipeProgress(SWIPE_COMMIT_PX / 2)).toBe(0.5);
    expect(swipeProgress(-SWIPE_COMMIT_PX * 2)).toBe(1);
  });

  it("stays out of the way of the browser's back gesture", () => {
    expect(startsAtScreenEdge(10, 390)).toBe(true);
    expect(startsAtScreenEdge(200, 390)).toBe(false);
  });
});
