import { describe, expect, it } from "bun:test";
import { buildItemRegularity } from "../src/item-regularity";

describe("buildItemRegularity", () => {
  const now = new Date("2026-06-16T12:00:00.000Z");

  it("returns empty stats when nothing has been tended", () => {
    expect(buildItemRegularity([], now, "UTC")).toEqual({
      tendedDates: [],
      tendedDayCount: 0,
      tendedDaysThisMonth: 0,
      typicalGapDays: null,
    });
  });

  it("counts unique tended days and the usual gap between them", () => {
    const regularity = buildItemRegularity(
      [
        { tendedAt: "2026-06-02T09:00:00.000Z" },
        { tendedAt: "2026-06-02T18:00:00.000Z" },
        { tendedAt: "2026-06-06T09:00:00.000Z" },
        { tendedAt: "2026-06-10T09:00:00.000Z" },
        { tendedAt: "2026-05-30T09:00:00.000Z" },
      ],
      now,
      "UTC",
    );

    expect(regularity.tendedDates).toEqual([
      "2026-05-30",
      "2026-06-02",
      "2026-06-06",
      "2026-06-10",
    ]);
    expect(regularity.tendedDayCount).toBe(4);
    expect(regularity.tendedDaysThisMonth).toBe(3);
    expect(regularity.typicalGapDays).toBe(4);
  });

  it("places late-evening UTC events on the next local day", () => {
    const regularity = buildItemRegularity(
      [{ tendedAt: "2026-06-15T22:30:00.000Z" }],
      new Date("2026-06-16T08:00:00.000Z"),
      "Europe/Belgrade",
    );

    expect(regularity.tendedDates).toEqual(["2026-06-16"]);
    expect(regularity.tendedDaysThisMonth).toBe(1);
  });
});
