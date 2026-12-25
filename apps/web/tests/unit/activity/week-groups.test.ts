import { afterEach, describe, expect, it } from "bun:test";
import type { ActivityEntryResponse } from "@/lib/activity/serialize";
import { formatActivityWeekLabel, groupActivityEntriesByWeek } from "@/lib/activity/week-groups";
import { restoreEnv } from "../../env";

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

function withTimeZone<T>(timeZone: string, fn: () => T): T {
  const previousTimeZone = process.env.TZ;
  process.env.TZ = timeZone;

  try {
    return fn();
  } finally {
    restoreEnv("TZ", previousTimeZone);
  }
}

describe("formatActivityWeekLabel", () => {
  const now = new Date("2026-06-17T12:00:00.000Z");

  it("labels the current calendar week", () => {
    expect(formatActivityWeekLabel(new Date("2026-06-14T12:00:00.000Z"), now)).toBe("This week");
  });

  it("labels the previous calendar week", () => {
    expect(formatActivityWeekLabel(new Date("2026-06-07T12:00:00.000Z"), now)).toBe("Last week");
  });

  it("formats older weeks by their starting date", () => {
    expect(formatActivityWeekLabel(new Date("2026-05-31T12:00:00.000Z"), now)).toBe(
      "Week of May 31, 2026",
    );
  });

  it("formats Serbian week labels", () => {
    expect(formatActivityWeekLabel(new Date("2026-06-14T12:00:00.000Z"), now, "sr")).toBe(
      "Ove nedelje",
    );
    expect(formatActivityWeekLabel(new Date("2026-06-07T12:00:00.000Z"), now, "sr")).toBe(
      "Prošle nedelje",
    );
    expect(formatActivityWeekLabel(new Date("2026-05-31T12:00:00.000Z"), now, "sr")).toContain(
      "Nedelja od",
    );
    expect(formatActivityWeekLabel(new Date("2026-05-31T12:00:00.000Z"), now, "sr")).not.toMatch(
      /мај|нед/i,
    );
  });

  it("labels the previous calendar week across spring and autumn DST transitions", () => {
    withTimeZone("Europe/Belgrade", () => {
      const afterSpringDst = new Date(2026, 3, 6);
      const springDstWeekStart = new Date(2026, 2, 29);

      expect(formatActivityWeekLabel(springDstWeekStart, afterSpringDst, "en")).toBe("Last week");
      expect(formatActivityWeekLabel(springDstWeekStart, afterSpringDst, "sr")).toBe(
        "Prošle nedelje",
      );

      const afterAutumnDst = new Date(2026, 10, 2);
      const autumnDstWeekStart = new Date(2026, 9, 25);

      expect(formatActivityWeekLabel(autumnDstWeekStart, afterAutumnDst, "en")).toBe("Last week");
      expect(formatActivityWeekLabel(autumnDstWeekStart, afterAutumnDst, "sr")).toBe(
        "Prošle nedelje",
      );
    });
  });
});

describe("groupActivityEntriesByWeek", () => {
  const originalDeviceZone = new Intl.DateTimeFormat().resolvedOptions().timeZone;

  afterEach(() => {
    process.env.TZ = originalDeviceZone;
  });

  it("labels last week the same when the device changes its clocks in between", () => {
    process.env.TZ = "America/Los_Angeles";
    const [group] = groupActivityEntriesByWeek(
      [event({ id: "before-dst", tendedAt: "2026-03-08T12:00:00.000Z" })],
      new Date("2026-03-18T12:00:00.000Z"),
      "en",
      "UTC",
    );

    expect(group.label).toBe("Last week");
  });

  it("places an entry in the week of its day in the account time zone", () => {
    const [group] = groupActivityEntriesByWeek(
      [event({ id: "sunday", tendedAt: "2026-06-13T23:30:00.000Z" })],
      new Date("2026-06-17T00:00:00.000Z"),
      "en",
      "Pacific/Auckland",
    );

    expect(group.key).toBe("2026-06-14");
    expect(group.label).toBe("This week");
  });

  const now = new Date("2026-06-17T12:00:00.000Z");

  it("groups entries into calendar weeks in newest-first order", () => {
    const groups = groupActivityEntriesByWeek(
      [
        event({ id: "old", tendedAt: "2026-05-31T12:00:00.000Z" }),
        event({ id: "current", tendedAt: "2026-06-16T12:00:00.000Z" }),
        event({ id: "previous", tendedAt: "2026-06-10T12:00:00.000Z" }),
      ],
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
      now,
    );

    expect(groups).toHaveLength(1);
    expect(groups[0]?.entries.map((entry) => entry.id)).toEqual(["wednesday", "monday", "sunday"]);
  });
});
