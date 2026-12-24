import { describe, expect, it } from "bun:test";
import { compareForHome, lifeAreasInUse } from "../src/home-list";
import { calendarDateString, weekOrder, zonedCalendarDayNoon } from "../src/time";

const item = (name: string, overrides = {}) => ({
  name,
  type: "want" as const,
  status: "needs_attention" as const,
  rhythmDays: 7,
  daysSinceLastTended: 9,
  ...overrides,
});
const order = (...items: ReturnType<typeof item>[]) =>
  items.sort(compareForHome).map((entry) => entry.name);

describe("compareForHome", () => {
  it("keeps a must ahead of a want that is similarly late", () => {
    expect(order(item("Want"), item("Must", { type: "must" }))).toEqual(["Must", "Want"]);
  });

  it("lets a long-drifted want lead a must that only just came due", () => {
    expect(
      order(
        item("Pay bills", { type: "must", rhythmDays: 30, daysSinceLastTended: 31 }),
        item("Call grandma", { daysSinceLastTended: 21 }),
      ),
    ).toEqual(["Call grandma", "Pay bills"]);
  });

  it("never lets an abandoned want outrank a must that is truly late", () => {
    expect(
      order(
        item("Learn guitar", { rhythmDays: 1, daysSinceLastTended: 300 }),
        item("Change bed sheets", { type: "must", daysSinceLastTended: 14 }),
      ),
    ).toEqual(["Change bed sheets", "Learn guitar"]);
  });

  it("weighs lateness against the rhythm, not in raw days", () => {
    expect(
      order(
        item("Yearly check", { rhythmDays: 365, daysSinceLastTended: 380 }),
        item("Weekly walk", { daysSinceLastTended: 14 }),
      ),
    ).toEqual(["Weekly walk", "Yearly check"]);
  });

  it("keeps status first", () => {
    expect(
      order(
        item("Stale must", { type: "must", status: "getting_stale", daysSinceLastTended: 7 }),
        item("Late want"),
      ),
    ).toEqual(["Late want", "Stale must"]);
  });
});

describe("lifeAreasInUse", () => {
  it("keeps only used areas, in display order, with unlisted ones last", () => {
    expect(
      lifeAreasInUse(
        [
          { lifeArea: "personal" },
          { lifeArea: "pets" },
          { lifeArea: null },
          { lifeArea: "health" },
          { lifeArea: "pets" },
        ],
        ["health", "household", "pets"],
      ),
    ).toEqual(["health", "pets", "personal"]);
  });
});

describe("zonedCalendarDayNoon", () => {
  it("lands on the chosen day even far from UTC", () => {
    for (const zone of ["Pacific/Auckland", "Pacific/Kiritimati", "America/Los_Angeles", "UTC"]) {
      expect(calendarDateString(zonedCalendarDayNoon("2026-01-15", zone), zone)).toBe("2026-01-15");
    }
  });
});

describe("weekOrder", () => {
  it("starts on Monday in Serbian and Sunday in English", () => {
    expect(weekOrder([0, 1, 2, 3, 4, 5, 6], "sr")).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(weekOrder([0, 1, 2, 3, 4, 5, 6], "en")).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
});
