import { describe, expect, it } from "bun:test";
import { isoToDateInputValue, todayDateInputValue } from "@/lib/onboarding/constants";

describe("todayDateInputValue", () => {
  it("uses the account's calendar date instead of UTC or the device", () => {
    const instant = new Date("2026-06-15T23:00:00.000Z");
    expect(todayDateInputValue("Europe/Belgrade", instant)).toBe("2026-06-16");
    expect(todayDateInputValue("America/Los_Angeles", instant)).toBe("2026-06-15");
  });
});

describe("isoToDateInputValue", () => {
  it("reads a timestamp as its day in the account time zone", () => {
    const iso = "2026-06-16T22:30:00.000Z";
    expect(isoToDateInputValue(iso, "UTC")).toBe("2026-06-16");
    expect(isoToDateInputValue(iso, "Europe/Belgrade")).toBe("2026-06-17");
  });
});
