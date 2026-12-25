import { describe, expect, it } from "bun:test";
import { centeredScrollOffset, timeMenuPosition } from "../../src/utils/timeMenu";

const screen = { width: 360, height: 640 };
const insets = { top: 24, bottom: 48, left: 0, right: 0 };

describe("timeMenuPosition", () => {
  it("opens below the trigger when there is room", () => {
    const trigger = { x: 40, y: 100, width: 120, height: 48 };

    expect(timeMenuPosition(trigger, screen, insets, 1)).toEqual({
      top: 152,
      left: 40,
      width: 120,
      maxHeight: 220,
    });
  });

  it("opens above a trigger near the bottom and stays attached to it", () => {
    const trigger = { x: 40, y: 520, width: 120, height: 48 };

    expect(timeMenuPosition(trigger, screen, insets, 1)).toEqual({
      bottom: 124,
      left: 40,
      width: 120,
      maxHeight: 220,
    });
  });

  it("widens for enlarged text without leaving the right edge", () => {
    const trigger = { x: 260, y: 100, width: 80, height: 60 };
    const position = timeMenuPosition(trigger, screen, insets, 2);

    expect(position.width).toBe(224);
    expect(position.left).toBe(128);
    expect(position.maxHeight).toBe(420);
  });
});

describe("centeredScrollOffset", () => {
  it("centers the selected row", () => {
    expect(centeredScrollOffset({ y: 1584, height: 44 }, 220)).toBe(1496);
  });

  it("does not scroll above the first row", () => {
    expect(centeredScrollOffset({ y: 0, height: 44 }, 220)).toBe(0);
  });
});
