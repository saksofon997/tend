import { describe, expect, it } from "bun:test";
import {
  dateInputToIso,
  isoToDateInputValue,
  toLocalDateString,
  todayDateInputValue,
} from "@/lib/onboarding/constants";

describe("toLocalDateString", () => {
  it("formats using local calendar date parts", () => {
    const date = new Date(2026, 5, 16, 1, 0, 0);
    expect(toLocalDateString(date)).toBe("2026-06-16");
  });
});

describe("todayDateInputValue", () => {
  it("uses local calendar date instead of UTC", () => {
    const earlyMorningLocal = new Date(2026, 5, 16, 1, 0, 0);
    expect(todayDateInputValue(earlyMorningLocal)).toBe("2026-06-16");
  });
});

describe("dateInputToIso", () => {
  it("stores calendar dates at UTC noon", () => {
    expect(dateInputToIso("2026-06-16")).toBe("2026-06-16T12:00:00.000Z");
  });

  it("stores noon in the account timezone so far-ahead zones keep the picked day", () => {
    const stored = dateInputToIso("2026-01-11", "Pacific/Auckland");
    expect(stored).toBe("2026-01-10T23:00:00.000Z");
    expect(isoToDateInputValue(stored, "Pacific/Auckland")).toBe("2026-01-11");
  });
});

describe("isoToDateInputValue", () => {
  it("round-trips calendar dates stored at UTC noon", () => {
    expect(isoToDateInputValue("2026-06-16T12:00:00.000Z")).toBe("2026-06-16");
  });

  it("uses local calendar date for timestamps not at UTC noon", () => {
    const iso = "2026-06-16T09:00:00.000Z";
    const localDate = toLocalDateString(new Date(iso));
    expect(isoToDateInputValue(iso)).toBe(localDate);
  });

  it("does not shift a stored calendar date backward on edit", () => {
    const stored = dateInputToIso("2026-06-16");
    expect(isoToDateInputValue(stored)).toBe("2026-06-16");
  });

  it("defaults to the account day rather than the device day", () => {
    expect(isoToDateInputValue("2026-01-10T23:30:00.000Z", "Europe/Belgrade")).toBe("2026-01-11");
  });
});
