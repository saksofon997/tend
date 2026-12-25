import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { dateInputToIso, isoToDateInputValue } from "../../src/constants";
import { groupEventsByWeek, replaceActivityEvent } from "../../src/hooks/useActivityEvents";
import type { ActivityEntryResponse } from "../../src/types";
import { formatDisplayDate } from "../../src/utils/dates";

function event(overrides: Partial<ActivityEntryResponse>): ActivityEntryResponse {
  return {
    id: "event-1",
    itemId: "item-1",
    itemName: "Water plants",
    itemType: "want",
    tendedAt: "2026-06-10T12:00:00.000Z",
    createdAt: "2026-06-10T12:00:00.000Z",
    ...overrides,
  };
}

describe("replaceActivityEvent", () => {
  it("replaces an edited activity event and keeps newest events first", () => {
    const updated = event({
      id: "event-1",
      tendedAt: "2026-06-22T12:00:00.000Z",
    });

    const events = replaceActivityEvent(
      [
        event({ id: "event-1", tendedAt: "2026-06-10T12:00:00.000Z" }),
        event({ id: "event-2", tendedAt: "2026-06-20T12:00:00.000Z" }),
      ],
      updated,
    );

    expect(events.map((activityEvent) => activityEvent.id)).toEqual(["event-1", "event-2"]);
    expect(events[0]).toEqual(updated);
  });
});

describe("activity dates with a Belgrade account on a UTC device", () => {
  const timeZone = "Europe/Belgrade";
  const hostTimeZone = process.env.TZ;

  beforeAll(() => {
    process.env.TZ = "UTC";
  });

  afterAll(() => {
    process.env.TZ = hostTimeZone ?? "Etc/UTC";
  });

  const lateSaturdayUtc = event({ id: "late", tendedAt: "2026-01-10T23:30:00.000Z" });

  it("groups a Saturday 23:30 UTC event under the week starting that Belgrade Sunday", () => {
    const groups = groupEventsByWeek(
      [lateSaturdayUtc, event({ id: "saturday", tendedAt: "2026-01-10T22:30:00.000Z" })],
      timeZone,
      new Date("2026-02-04T12:00:00.000Z"),
    );

    expect(groups.map((group) => [group.label, group.events.map(({ id }) => id)])).toEqual([
      ["Week of Jan 11, 2026", ["late"]],
      ["Week of Jan 4, 2026", ["saturday"]],
    ]);
  });

  it("decides the current and previous week from the account day", () => {
    const groups = groupEventsByWeek(
      [lateSaturdayUtc, event({ id: "saturday", tendedAt: "2026-01-10T22:30:00.000Z" })],
      timeZone,
      new Date("2026-01-10T23:45:00.000Z"),
    );

    expect(groups.map((group) => group.label)).toEqual(["This week", "Last week"]);
  });

  it("defaults the row and edit date to Sunday", () => {
    expect(isoToDateInputValue(lateSaturdayUtc.tendedAt, timeZone)).toBe("2026-01-11");
  });

  it("saves a picked day as that day in far-ahead account timezones", () => {
    const stored = dateInputToIso("2026-01-11", "Pacific/Auckland");
    expect(isoToDateInputValue(stored, "Pacific/Auckland")).toBe("2026-01-11");
  });

  it("groups and formats events from any year the API accepts", () => {
    const early = event({ id: "early", tendedAt: "0099-03-01T12:00:00.000Z" });
    const late = event({ id: "last", tendedAt: "9999-12-31T23:30:00.000Z" });

    expect(groupEventsByWeek([late, early], timeZone).map((group) => group.label)).toEqual([
      "Week of Dec 26, 9999",
      "Week of Mar 1, 99",
    ]);
    expect(formatDisplayDate(isoToDateInputValue(late.tendedAt, timeZone))).toBe("Jan 1, 10000");
  });

  it("wires the account day into both filters and the edit form", () => {
    const appSource = readFileSync(join(import.meta.dir, "../../App.tsx"), "utf8");

    expect(appSource).toContain("const accountToday = calendarDateString(new Date(), timeZone);");
    expect(appSource.match(/maxDate=\{accountToday\}/g)).toHaveLength(2);
    expect(appSource).toContain("const eventDate = isoToDateInputValue(event.tendedAt, timeZone);");
    expect(appSource).toContain("useState(eventDate)");
  });
});
