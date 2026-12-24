import { describe, expect, it } from "bun:test";
import { dateInputToIso } from "../../src/constants";
import type { ItemResponse } from "../../src/types";
import { itemFormValuesFromItem, withLastTendedDate } from "../../src/utils/itemFormValues";

const baseItem: ItemResponse = {
  id: "item-1",
  name: "Water plants",
  type: "want",
  rhythmDays: 7,
  lifeArea: "home",
  sharedWith: null,
  canDelete: true,
  lastTendedAt: "2026-06-10T12:00:00.000Z",
  status: "fresh",
  daysSinceLastTended: 8,
  archivedAt: null,
  createdAt: "2026-06-01T12:00:00.000Z",
  updatedAt: "2026-06-10T12:00:00.000Z",
};

describe("itemFormValuesFromItem", () => {
  it("maps item fields into edit form values", () => {
    expect(itemFormValuesFromItem(baseItem)).toEqual({
      name: "Water plants",
      type: "want",
      rhythmDays: 7,
      lifeArea: "home",
      lastTendedDate: "",
      sharedWithEmail: "",
    });
  });

  it("maps shared user email into edit form values", () => {
    const item = {
      ...baseItem,
      sharedWith: { id: "user-2", displayName: "Mira", email: "mira@example.com" },
    };

    expect(itemFormValuesFromItem(item).sharedWithEmail).toBe("mira@example.com");
  });
});

describe("withLastTendedDate", () => {
  const values = itemFormValuesFromItem(baseItem);

  it("shows the last tended day in the account time zone", () => {
    const lastTendedAt = "2026-06-10T22:30:00.000Z";
    expect(withLastTendedDate(values, lastTendedAt, "UTC").lastTendedDate).toBe("2026-06-10");
    expect(withLastTendedDate(values, lastTendedAt, "Pacific/Auckland").lastTendedDate).toBe(
      "2026-06-11",
    );
  });

  it("keeps a chosen day whatever the zone", () => {
    const chosen = { ...values, lastTendedDate: "2026-12-24" };
    expect(withLastTendedDate(chosen, null, "Pacific/Auckland").lastTendedDate).toBe("2026-12-24");
  });

  it("uses today when lastTendedAt is missing", () => {
    expect(withLastTendedDate(values, null, "UTC").lastTendedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("round-trips a chosen day through saving and editing across DST", () => {
    const now = new Date("2027-01-15T00:00:00.000Z");
    for (const day of ["2026-04-05", "2026-09-27", "2026-12-24"]) {
      const stored = dateInputToIso(day, "Pacific/Auckland", now);
      expect(withLastTendedDate(values, stored, "Pacific/Auckland").lastTendedDate).toBe(day);
    }
  });
});
