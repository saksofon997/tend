import { describe, expect, it } from "bun:test";
import { itemEditValues, itemUpdateBody } from "@/lib/items/item-edit";
import type { ItemResponse } from "@/lib/items/serialize";

const item: ItemResponse = {
  id: "item-1",
  name: "Water plants",
  type: "want",
  rhythmDays: 7,
  lifeArea: "household",
  sharedWith: { id: "user-2", displayName: "Mira", email: "mira@example.com" },
  canDelete: true,
  lastTendedAt: "2026-06-10T22:30:00.000Z",
  status: "fresh",
  daysSinceLastTended: 0,
  archivedAt: null,
  createdAt: "2026-06-01T12:00:00.000Z",
  updatedAt: "2026-06-10T22:30:00.000Z",
};

describe("itemEditValues", () => {
  it("shows the last tended day in the user's timezone", () => {
    expect(itemEditValues(item, "Europe/Belgrade").lastTendedDate).toBe("2026-06-11");
  });

  it("leaves the date blank when nothing has been tended", () => {
    expect(itemEditValues({ ...item, lastTendedAt: null }, "UTC").lastTendedDate).toBe("");
  });
});

describe("itemUpdateBody", () => {
  const opened = itemEditValues(item, "UTC");

  it("leaves tend history out of a rename", () => {
    expect(itemUpdateBody({ ...opened, name: " Water the plants " }, opened)).toEqual({
      name: "Water the plants",
      type: "want",
      rhythmDays: 7,
      lifeArea: "household",
      sharedWithEmail: "mira@example.com",
    });
  });

  it("sends a date the user picked", () => {
    expect(itemUpdateBody({ ...opened, lastTendedDate: "2026-06-08" }, opened)).toHaveProperty(
      "lastTendedAt",
      "2026-06-08T12:00:00.000Z",
    );
  });
});
