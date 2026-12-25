import { describe, expect, it } from "bun:test";
import {
  calendarDaysBetween,
  calendarWeekStart,
  isCalendarDate,
  isValidTimeZone,
  localDateInTimeZone,
  zonedCalendarDayEnd,
  zonedCalendarDayStart,
  zonedLocalDateToInstant,
} from "../src/time";

describe("isCalendarDate", () => {
  it("accepts a real YYYY-MM-DD day", () => {
    expect(isCalendarDate("2026-08-19")).toBe(true);
  });

  it("rejects locale-typed and incomplete dates", () => {
    expect(isCalendarDate("21. 02. yyyy")).toBe(false);
    expect(isCalendarDate("21. 02. 2026")).toBe(false);
    expect(isCalendarDate("2026-02-31")).toBe(false);
    expect(isCalendarDate("")).toBe(false);
  });
});

describe("calendarDaysBetween", () => {
  it("counts whole calendar days between UTC date keys", () => {
    const earlier = new Date("2026-06-04T12:00:00.000Z");
    const later = new Date("2026-06-15T12:00:00.000Z");
    expect(calendarDaysBetween(earlier, later)).toBe(11);
  });

  it("returns zero for the same calendar day even when hours differ", () => {
    const earlier = new Date("2026-06-16T01:00:00.000Z");
    const later = new Date("2026-06-16T23:00:00.000Z");
    expect(calendarDaysBetween(earlier, later)).toBe(0);
  });

  it("returns one for adjacent calendar days", () => {
    const earlier = new Date("2026-06-15T23:00:00.000Z");
    const later = new Date("2026-06-16T01:00:00.000Z");
    expect(calendarDaysBetween(earlier, later)).toBe(1);
  });

  it("counts calendar days in a timezone", () => {
    const earlier = new Date("2026-06-15T22:30:00.000Z");
    const later = new Date("2026-06-16T00:30:00.000Z");
    expect(calendarDaysBetween(earlier, later)).toBe(1);
    expect(calendarDaysBetween(earlier, later, "Europe/Belgrade")).toBe(0);
  });
});

describe("timezone helpers", () => {
  it("validates IANA timezone names", () => {
    expect(isValidTimeZone("Europe/Belgrade")).toBe(true);
    expect(isValidTimeZone("Not/AZone")).toBe(false);
  });

  it("converts an instant to local wall time in a timezone", () => {
    const localDate = localDateInTimeZone(new Date("2026-06-17T10:30:00.000Z"), "Europe/Belgrade");

    expect(localDate.getFullYear()).toBe(2026);
    expect(localDate.getMonth()).toBe(5);
    expect(localDate.getDate()).toBe(17);
    expect(localDate.getHours()).toBe(12);
    expect(localDate.getMinutes()).toBe(30);
  });

  it("converts local wall time in a timezone back to an instant", () => {
    const instant = zonedLocalDateToInstant(new Date(2026, 5, 17, 12, 30, 0), "Europe/Belgrade");

    expect(instant.toISOString()).toBe("2026-06-17T10:30:00.000Z");
  });

  it("covers a calendar day in the given timezone", () => {
    expect(zonedCalendarDayStart("2026-08-01", "UTC").toISOString()).toBe(
      "2026-08-01T00:00:00.000Z",
    );
    expect(zonedCalendarDayEnd("2026-08-01", "UTC").toISOString()).toBe("2026-08-01T23:59:59.999Z");
    expect(zonedCalendarDayStart("2026-08-01", "Europe/Belgrade").toISOString()).toBe(
      "2026-07-31T22:00:00.000Z",
    );
    expect(zonedCalendarDayEnd("2026-08-01", "Europe/Belgrade").toISOString()).toBe(
      "2026-08-01T21:59:59.999Z",
    );
  });
});

describe("calendarWeekStart", () => {
  it("returns the Sunday on or before a calendar day", () => {
    expect(calendarWeekStart(new Date("2026-01-11T12:00:00.000Z"), "UTC")).toBe("2026-01-11");
    expect(calendarWeekStart(new Date("2026-01-10T12:00:00.000Z"), "UTC")).toBe("2026-01-04");
  });

  it("uses the calendar day in the given timezone", () => {
    const lateSaturdayUtc = new Date("2026-01-10T23:30:00.000Z");
    expect(calendarWeekStart(lateSaturdayUtc, "Europe/Belgrade")).toBe("2026-01-11");
  });

  it("crosses month and year boundaries", () => {
    expect(calendarWeekStart(new Date("2026-01-02T12:00:00.000Z"), "UTC")).toBe("2025-12-28");
  });

  it("handles the earliest and latest years the API accepts", () => {
    expect(calendarWeekStart(new Date("0099-03-01T12:00:00.000Z"), "UTC")).toBe("0099-03-01");
    expect(calendarWeekStart(new Date("9999-12-31T23:30:00.000Z"), "Europe/Belgrade")).toBe(
      "9999-12-26",
    );
  });
});
