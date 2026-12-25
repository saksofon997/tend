import { afterEach, describe, expect, it, spyOn } from "bun:test";
import {
  calendarDateString,
  calendarDatesInclusive,
  calendarDaysBetween,
  calendarWeekStart,
  instantForCalendarDay,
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

describe("calendarWeekStart", () => {
  it("returns the Sunday on or before a day", () => {
    expect(calendarWeekStart("2026-03-08")).toBe("2026-03-08");
    expect(calendarWeekStart("2026-03-14")).toBe("2026-03-08");
    expect(calendarWeekStart("2027-01-01")).toBe("2026-12-27");
  });
});

describe("instantForCalendarDay", () => {
  const now = new Date("2027-01-15T00:00:00.000Z");
  const originalDeviceZone = new Intl.DateTimeFormat().resolvedOptions().timeZone;

  afterEach(() => {
    process.env.TZ = originalDeviceZone;
  });

  it("keeps Dec 24 on Dec 24 in Auckland", () => {
    expect(instantForCalendarDay("2026-12-24", "Pacific/Auckland", now).toISOString()).toBe(
      "2026-12-23T23:00:00.000Z",
    );
  });

  it("stores today as now instead of a later noon", () => {
    const morning = new Date("2026-12-24T14:00:00.000Z");
    expect(instantForCalendarDay("2026-12-24", "America/Los_Angeles", morning)).toEqual(morning);
  });

  it("keeps a day the device's own calendar skipped", () => {
    process.env.TZ = "Pacific/Apia";
    expect(instantForCalendarDay("2011-12-30", "UTC", now).toISOString()).toBe(
      "2011-12-30T12:00:00.000Z",
    );
  });

  for (const deviceZone of ["UTC", "America/Los_Angeles", "Pacific/Kiritimati"]) {
    it(`round-trips every day of a year with the device in ${deviceZone}`, () => {
      process.env.TZ = deviceZone;
      expect(new Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(deviceZone);

      for (const accountZone of [
        "Pacific/Auckland",
        "Pacific/Kiritimati",
        "Pacific/Pago_Pago",
        "America/New_York",
        "Europe/Belgrade",
        "Australia/Lord_Howe",
      ]) {
        for (const day of calendarDatesInclusive("2026-01-01", "2026-12-31")) {
          expect(
            calendarDateString(instantForCalendarDay(day, accountZone, now), accountZone),
          ).toBe(day);
        }
      }
    });
  }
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

describe("calendarDateString", () => {
  it("shares one formatter between differently cased spellings of a timezone", () => {
    const formatterSpy = spyOn(Intl, "DateTimeFormat");

    try {
      const instant = new Date("2026-06-15T22:30:00.000Z");
      const spellings = ["Pacific/Chatham", "pacific/chatham", "PACIFIC/CHATHAM"];

      expect(spellings.map((zone) => calendarDateString(instant, zone))).toEqual([
        "2026-06-16",
        "2026-06-16",
        "2026-06-16",
      ]);
      expect(formatterSpy).toHaveBeenCalledTimes(1);
    } finally {
      formatterSpy.mockRestore();
    }
  });
});
