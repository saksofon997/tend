import { describe, expect, it } from "bun:test";
import {
  dateInputToIso,
  isoToDateInputValue,
  todayDateInputValue,
} from "@/lib/onboarding/constants";

const now = new Date("2027-01-15T00:00:00.000Z");

describe("todayDateInputValue", () => {
  it("uses the account's calendar date instead of UTC or the device", () => {
    const instant = new Date("2026-06-15T23:00:00.000Z");
    expect(todayDateInputValue("Europe/Belgrade", instant)).toBe("2026-06-16");
    expect(todayDateInputValue("America/Los_Angeles", instant)).toBe("2026-06-15");
  });
});

describe("dateInputToIso", () => {
  it("stores calendar dates at noon in the account time zone", () => {
    expect(dateInputToIso("2026-06-16", "UTC", now)).toBe("2026-06-16T12:00:00.000Z");
    expect(dateInputToIso("2026-12-24", "Pacific/Auckland", now)).toBe("2026-12-23T23:00:00.000Z");
  });

  it("stores today as the current moment", () => {
    expect(dateInputToIso("2027-01-15", "Pacific/Auckland", now)).toBe(now.toISOString());
  });
});

describe("isoToDateInputValue", () => {
  it("reads a timestamp as its day in the account time zone", () => {
    const iso = "2026-06-16T22:30:00.000Z";
    expect(isoToDateInputValue(iso, "UTC")).toBe("2026-06-16");
    expect(isoToDateInputValue(iso, "Europe/Belgrade")).toBe("2026-06-17");
  });

  it("does not shift a chosen date on edit", () => {
    for (const day of ["2026-04-05", "2026-09-27", "2026-12-24"]) {
      const stored = dateInputToIso(day, "Pacific/Auckland", now);
      expect(isoToDateInputValue(stored, "Pacific/Auckland")).toBe(day);
    }
  });
});
