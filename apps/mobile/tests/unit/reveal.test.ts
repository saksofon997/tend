import { describe, expect, it } from "bun:test";
import { revealState } from "../../src/utils/reveal";

describe("revealState", () => {
  it("hides closing rows from TalkBack and touch while they are still drawn", () => {
    expect(revealState(false, true, true)).toMatchObject({
      moving: true,
      mounted: true,
      accessibilityElementsHidden: true,
      importantForAccessibility: "no-hide-descendants",
      pointerEvents: "none",
    });
  });

  it("unmounts collapsed rows once they come to rest", () => {
    expect(revealState(false, true, false)).toMatchObject({ moving: false, mounted: false });
  });

  it("keeps moving when reversed part way", () => {
    expect(revealState(true, true, null)).toMatchObject({
      moving: true,
      mounted: true,
      pointerEvents: "auto",
    });
  });

  it("shows the final state at once without animation", () => {
    expect(revealState(false, false, null)).toMatchObject({ moving: false, mounted: false });
    expect(revealState(true, false, false)).toMatchObject({ moving: false, mounted: true });
  });
});
