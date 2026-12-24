import { describe, expect, it } from "bun:test";
import { SWIPE_COMMIT_PX, commitsSwipe, isSwipe } from "../../src/utils/swipe";

describe("swipe gesture", () => {
  it("leaves scrolling alone", () => {
    expect(isSwipe(30, 40)).toBe(false);
    expect(isSwipe(6, 0)).toBe(false);
    expect(isSwipe(-30, 5)).toBe(true);
  });

  it("commits past the threshold in either direction", () => {
    expect(commitsSwipe(SWIPE_COMMIT_PX - 1)).toBe(false);
    expect(commitsSwipe(SWIPE_COMMIT_PX)).toBe(true);
    expect(commitsSwipe(-SWIPE_COMMIT_PX)).toBe(true);
  });
});
