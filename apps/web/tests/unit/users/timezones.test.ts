import { describe, expect, it } from "bun:test";
import { browserTimeZone } from "@/lib/users/browser-timezone";
import { listTimeZones } from "@/lib/users/timezones";

describe("browserTimeZone", () => {
  it("returns a non-empty timezone name", () => {
    expect(browserTimeZone().length).toBeGreaterThan(0);
  });
});

describe("listTimeZones", () => {
  it("includes extra timezone names and keeps the list unique", () => {
    const zones = listTimeZones(["Europe/Belgrade", "Europe/Belgrade", ""]);
    expect(zones).toContain("Europe/Belgrade");
    expect(zones.filter((zone) => zone === "Europe/Belgrade")).toHaveLength(1);
    expect(zones).toEqual([...zones].sort((left, right) => left.localeCompare(right)));
  });
});
