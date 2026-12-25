import { describe, expect, it } from "bun:test";
import { shiftYearMonth } from "@tend/domain";
import {
  calendarDayAction,
  isDateInMonth,
  monthOfDate,
  selectionForMonth,
} from "../../src/utils/calendarSelection";

describe("selectionForMonth", () => {
  const today = "2026-12-25";
  const current = monthOfDate(today);

  it("clears the selection when another month is shown", () => {
    expect(selectionForMonth(shiftYearMonth(current.year, current.month, -1), today)).toBeNull();
  });

  it("clears the selection across a year boundary", () => {
    const next = shiftYearMonth(current.year, current.month, 1);

    expect(next).toEqual({ year: 2027, month: 1 });
    expect(selectionForMonth(next, today)).toBeNull();
  });

  it("does not match the same month of another year", () => {
    expect(selectionForMonth({ year: 2025, month: 12 }, today)).toBeNull();
  });

  it("selects today again on returning to the current month", () => {
    const next = shiftYearMonth(current.year, current.month, 1);

    expect(selectionForMonth(shiftYearMonth(next.year, next.month, -1), today)).toBe(today);
  });
});

describe("isDateInMonth", () => {
  it("pads single-digit months", () => {
    expect(isDateInMonth("2027-01-05", { year: 2027, month: 1 })).toBe(true);
    expect(isDateInMonth("2027-11-05", { year: 2027, month: 1 })).toBe(false);
  });
});

describe("calendarDayAction", () => {
  const today = "2026-12-31";

  it("offers to add an empty day up to today", () => {
    expect(calendarDayAction({ date: today, today, tended: false, eventCount: 0 })).toBe("add");
  });

  it("offers nothing for a future date in the next year", () => {
    expect(
      calendarDayAction({ date: "2027-01-01", today, tended: false, eventCount: 0 }),
    ).toBeNull();
  });

  it("offers to remove a day with logged events", () => {
    expect(calendarDayAction({ date: today, today, tended: true, eventCount: 1 })).toBe("remove");
  });

  it("offers nothing for a tended day whose events are not loaded", () => {
    expect(calendarDayAction({ date: today, today, tended: true, eventCount: 0 })).toBeNull();
  });
});
