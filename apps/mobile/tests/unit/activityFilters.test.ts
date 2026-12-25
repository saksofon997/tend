import { describe, expect, it } from "bun:test";
import {
  EMPTY_ACTIVITY_FILTERS,
  activeCriteria,
  hasActivityFilters,
  isDateRangeReversed,
  removeCriterion,
  toActivityListParams,
} from "../../src/utils/activityFilters";

const filled = {
  name: " plants ",
  type: "must",
  from: "2026-08-01",
  to: "2026-08-19",
} as const;

describe("activity filters", () => {
  it("summarizes secondary criteria but not the visible name search", () => {
    expect(activeCriteria(filled)).toEqual(["type", "from", "to"]);
    expect(activeCriteria({ ...EMPTY_ACTIVITY_FILTERS, name: "plants" })).toEqual([]);
  });

  it("removes one criterion and keeps the others", () => {
    expect(removeCriterion(filled, "from")).toEqual({ ...filled, from: "" });
  });

  it("offers Clear for a name or any criterion", () => {
    expect(hasActivityFilters(EMPTY_ACTIVITY_FILTERS)).toBe(false);
    expect(hasActivityFilters({ ...EMPTY_ACTIVITY_FILTERS, name: "  " })).toBe(false);
    expect(hasActivityFilters({ ...EMPTY_ACTIVITY_FILTERS, name: "plants" })).toBe(true);
    expect(hasActivityFilters({ ...EMPTY_ACTIVITY_FILTERS, to: "2026-08-01" })).toBe(true);
  });

  it("builds request params from filled filters", () => {
    expect(toActivityListParams(filled)).toEqual({
      q: "plants",
      type: "must",
      from: "2026-08-01",
      to: "2026-08-19",
    });
  });

  it("keeps reversed dates visible and removable but never requests them", () => {
    const reversed = { ...EMPTY_ACTIVITY_FILTERS, from: "2026-08-19", to: "2026-08-01" };

    expect(isDateRangeReversed(reversed)).toBe(true);
    expect(activeCriteria(reversed)).toEqual(["from", "to"]);
    expect(hasActivityFilters(reversed)).toBe(true);
    expect(toActivityListParams(reversed)).toEqual({
      q: undefined,
      type: undefined,
      from: undefined,
      to: undefined,
    });
    expect(isDateRangeReversed(removeCriterion(reversed, "to"))).toBe(false);
  });

  it("accepts a same-day range", () => {
    expect(isDateRangeReversed({ ...filled, to: filled.from })).toBe(false);
  });
});
