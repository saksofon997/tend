import { describe, expect, it } from "bun:test";
import {
  PAPER_LINE_HEIGHT,
  paperLineCount,
  paperMetrics,
  paperRuleOffset,
} from "@utils/paperLines";

describe("paper rules", () => {
  it("places the first rule on the Newsreader baseline", () => {
    expect(paperRuleOffset(0)).toBeCloseTo(18.23, 2);
  });

  it("steps each following rule by one line", () => {
    expect(paperRuleOffset(2) - paperRuleOffset(1)).toBe(PAPER_LINE_HEIGHT);
  });

  it("covers the taller of the page and the writing", () => {
    expect(paperLineCount(10, 140)).toBe(5);
    expect(paperLineCount(140, 28)).toBe(5);
    expect(paperLineCount(0, 0)).toBe(1);
  });

  it("keeps rules under the text at large font sizes", () => {
    const { fontSize, lineHeight } = paperMetrics(1.6);
    expect(fontSize).toBeCloseTo(28.8, 5);
    expect(paperRuleOffset(0, 1.6)).toBeCloseTo(paperRuleOffset(0) * 1.6, 5);
    expect(paperRuleOffset(3, 1.6) - paperRuleOffset(2, 1.6)).toBeCloseTo(lineHeight, 5);
    expect(paperLineCount(lineHeight * 5, 0, 1.6)).toBe(5);
  });
});
