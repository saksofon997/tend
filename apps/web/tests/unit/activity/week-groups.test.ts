import { describe, expect, it } from "bun:test";
import type { ActivityEntryResponse } from "@/lib/activity/serialize";
import { formatActivityWeekLabel, groupActivityEntriesByWeek } from "@/lib/activity/week-groups";

function event(
  overrides: Partial<ActivityEntryResponse> & Pick<ActivityEntryResponse, "id">,
): ActivityEntryResponse {
  return {
    itemId: "item-1",
    itemName: "Water plants",
    itemType: "want",
    tendedAt: "2026-06-16T12:00:00.000Z",
    createdAt: "2026-06-16T12:00:00.000Z",
    ...overrides,
  };
}

describe("formatActivityWeekLabel", () => {
  const currentWeekStart = "2026-06-14";

  it("labels the current calendar week", () => {
    expect(formatActivityWeekLabel("2026-06-14", currentWeekStart)).toBe("This week");
  });

  it("labels the previous calendar week", () => {
    expect(formatActivityWeekLabel("2026-06-07", currentWeekStart)).toBe("Last week");
  });

  it("formats older weeks by their starting date", () => {
    expect(formatActivityWeekLabel("2026-05-31", currentWeekStart)).toBe("Week of May 31, 2026");
  });

  it("formats Serbian week labels", () => {
    expect(formatActivityWeekLabel("2026-06-14", currentWeekStart, "sr")).toBe("Ove nedelje");
    expect(formatActivityWeekLabel("2026-06-07", currentWeekStart, "sr")).toBe("Prošle nedelje");
    expect(formatActivityWeekLabel("2026-05-31", currentWeekStart, "sr")).toContain("Nedelja od");
    expect(formatActivityWeekLabel("2026-05-31", currentWeekStart, "sr")).not.toMatch(/мај|нед/i);
  });
});

describe("groupActivityEntriesByWeek", () => {
  const now = new Date("2026-06-17T12:00:00.000Z");

  it("groups entries into calendar weeks in newest-first order", () => {
    const groups = groupActivityEntriesByWeek(
      [
        event({ id: "old", tendedAt: "2026-05-31T12:00:00.000Z" }),
        event({ id: "current", tendedAt: "2026-06-16T12:00:00.000Z" }),
        event({ id: "previous", tendedAt: "2026-06-10T12:00:00.000Z" }),
      ],
      "UTC",
      now,
    );

    expect(groups.map((group) => group.label)).toEqual([
      "This week",
      "Last week",
      "Week of May 31, 2026",
    ]);
    expect(groups.map((group) => group.entries.map((entry) => entry.id))).toEqual([
      ["current"],
      ["previous"],
      ["old"],
    ]);
  });

  it("keeps entries within each week sorted by tended date", () => {
    const groups = groupActivityEntriesByWeek(
      [
        event({ id: "monday", tendedAt: "2026-06-15T12:00:00.000Z" }),
        event({ id: "wednesday", tendedAt: "2026-06-17T12:00:00.000Z" }),
        event({ id: "sunday", tendedAt: "2026-06-14T12:00:00.000Z" }),
      ],
      "UTC",
      now,
    );

    expect(groups).toHaveLength(1);
    expect(groups[0]?.entries.map((entry) => entry.id)).toEqual(["wednesday", "monday", "sunday"]);
  });

  describe("with a Belgrade account on a UTC device", () => {
    const saturdayNightUtc = event({ id: "late", tendedAt: "2026-01-10T23:30:00.000Z" });

    it("puts a Saturday 23:30 UTC event in the week starting that Belgrade Sunday", () => {
      const groups = groupActivityEntriesByWeek(
        [saturdayNightUtc, event({ id: "saturday", tendedAt: "2026-01-10T22:30:00.000Z" })],
        "Europe/Belgrade",
        new Date("2026-02-04T12:00:00.000Z"),
      );

      expect(groups.map(({ key, label }) => ({ key, label }))).toEqual([
        { key: "2026-01-11", label: "Week of Jan 11, 2026" },
        { key: "2026-01-04", label: "Week of Jan 4, 2026" },
      ]);
    });

    it("decides the current week from the account day", () => {
      const groups = groupActivityEntriesByWeek(
        [saturdayNightUtc],
        "Europe/Belgrade",
        new Date("2026-01-10T23:45:00.000Z"),
      );

      expect(groups.map(({ key, label }) => ({ key, label }))).toEqual([
        { key: "2026-01-11", label: "This week" },
      ]);
    });
  });

  it("groups events from any year the API accepts", () => {
    const groups = groupActivityEntriesByWeek(
      [
        event({ id: "early", tendedAt: "0099-03-01T12:00:00.000Z" }),
        event({ id: "late", tendedAt: "9999-12-31T23:30:00.000Z" }),
      ],
      "Europe/Belgrade",
      now,
    );

    expect(groups.map((group) => group.label)).toEqual([
      "Week of Dec 26, 9999",
      "Week of Mar 1, 99",
    ]);
  });
});
