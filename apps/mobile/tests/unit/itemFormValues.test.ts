import { describe, expect, it } from "bun:test";
import type { ItemResponse } from "../../src/types";
import { itemFormValuesFromItem, itemUpdateBody } from "../../src/utils/itemFormValues";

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
      lastTendedDate: "2026-06-10",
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

  it("leaves the date blank when nothing has been tended", () => {
    const item = { ...baseItem, lastTendedAt: null };

    expect(itemFormValuesFromItem(item).lastTendedDate).toBe("");
  });
});

describe("itemUpdateBody", () => {
  const opened = itemFormValuesFromItem(baseItem);
  const openedWithoutTends = itemFormValuesFromItem({ ...baseItem, lastTendedAt: null });

  it("leaves tend history out of a rename", () => {
    expect(itemUpdateBody({ ...opened, name: " Water the plants " }, opened)).toEqual({
      name: "Water the plants",
      type: "want",
      rhythmDays: 7,
      lifeArea: "home",
      sharedWithEmail: null,
    });
  });

  it("does not log a tend when renaming an item without tends", () => {
    const body = itemUpdateBody({ ...openedWithoutTends, name: "Renamed" }, openedWithoutTends);

    expect(body).not.toHaveProperty("lastTendedAt");
  });

  it("does not log a tend when a picked date is cleared again", () => {
    const picked = { ...openedWithoutTends, lastTendedDate: "2026-06-08" };
    const body = itemUpdateBody({ ...picked, lastTendedDate: "" }, openedWithoutTends);

    expect(body).not.toHaveProperty("lastTendedAt");
  });

  it("sends a date the user picked", () => {
    expect(itemUpdateBody({ ...opened, lastTendedDate: "2026-06-08" }, opened)).toHaveProperty(
      "lastTendedAt",
      "2026-06-08T12:00:00.000Z",
    );
    expect(
      itemUpdateBody({ ...openedWithoutTends, lastTendedDate: "2026-06-08" }, openedWithoutTends),
    ).toHaveProperty("lastTendedAt", "2026-06-08T12:00:00.000Z");
  });
});
