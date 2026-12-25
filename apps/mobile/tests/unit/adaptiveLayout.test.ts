import { describe, expect, it } from "bun:test";
import {
  LARGE_TEXT_SCALE,
  periodColumns,
  statsFitInColumns,
  weekdaysFitInRow,
} from "../../src/utils/adaptiveLayout";

const cardWidth = (screen: number) => screen - 66;
const periods = ["Nedelja", "Mesec", "90 dana", "Sve"];
const days = (count: number) =>
  ["Pon", "Uto", "Sre", "Čet", "Pet", "Sub", "Ned"].map((label) => ({ label, count }));

describe("statsFitInColumns", () => {
  const short = [
    { label: "Times tended", value: "4" },
    { label: "Days with care", value: "3" },
    { label: "Shared tends", value: "1" },
  ];

  it("keeps short figures side by side at normal text size", () => {
    expect(statsFitInColumns(short, cardWidth(360), 1)).toBe(true);
  });

  it("stacks long Serbian labels at 130% on a 320 dp screen", () => {
    const stats = [
      { label: "Traži pažnju", value: "4" },
      { label: "Zapostavljeno", value: "3" },
      { label: "Sveže", value: "1" },
    ];

    expect(statsFitInColumns(stats, cardWidth(320), 1.3)).toBe(false);
  });

  it("stacks four-digit values with units even at normal text size", () => {
    const stats = ["Ovog meseca", "Obično na", "Ukupno"].map((label) => ({
      label,
      value: "1234",
      unit: "dana",
    }));

    expect(statsFitInColumns(stats, cardWidth(360), 1)).toBe(false);
  });
});

describe("periodColumns", () => {
  it("keeps four periods in one row at normal text size", () => {
    expect(periodColumns(periods, 328, 1)).toBe(4);
  });

  it("wraps to two columns at 200% on narrow screens", () => {
    expect(periodColumns(periods, 288, 2)).toBe(2);
    expect(periodColumns(periods, 328, 2)).toBe(2);
  });

  it("uses one column when a label cannot share a row", () => {
    expect(periodColumns(["Poslednjih devedeset dana", "Sve"], 288, 2)).toBe(1);
  });
});

describe("weekdaysFitInRow", () => {
  it("keeps seven cells for small counts at normal text size", () => {
    expect(weekdaysFitInRow(days(3), cardWidth(360), 1)).toBe(true);
  });

  it("lists weekdays at 200% text", () => {
    expect(weekdaysFitInRow(days(3), cardWidth(360), 2)).toBe(false);
  });

  it("lists weekdays when counts reach four digits", () => {
    expect(weekdaysFitInRow(days(1234), cardWidth(320), 1.3)).toBe(false);
  });
});

describe("LARGE_TEXT_SCALE", () => {
  it("includes the 130% that Android reports as slightly under 1.3", () => {
    expect(1.2999999523162842 >= LARGE_TEXT_SCALE).toBe(true);
  });
});
