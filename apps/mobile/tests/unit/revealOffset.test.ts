import { describe, expect, it } from "bun:test";
import { revealOffset } from "../../src/utils/revealOffset";

describe("revealOffset", () => {
  it("keeps the offset when the chip is already in view", () => {
    expect(revealOffset({ x: 100, width: 80 }, 320, 20, 16)).toBe(20);
  });

  it("scrolls forward to a chip past the right edge", () => {
    expect(revealOffset({ x: 500, width: 100 }, 320, 0, 16)).toBe(296);
  });

  it("scrolls back to a chip past the left edge", () => {
    expect(revealOffset({ x: 100, width: 80 }, 320, 300, 16)).toBe(84);
  });

  it("shows the start of a chip wider than the row", () => {
    expect(revealOffset({ x: 200, width: 400 }, 320, 0, 16)).toBe(184);
  });

  it("never scrolls before the start", () => {
    expect(revealOffset({ x: 0, width: 60 }, 320, 40, 16)).toBe(0);
  });
});
