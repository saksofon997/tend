import { describe, expect, it } from "bun:test";
import type { ReminderResponse } from "@/lib/reminders/serialize";
import { pickHighlight } from "@/lib/reminders/surface-reminders";

const reminder = (name: string, overrides: Partial<ReminderResponse> = {}): ReminderResponse => ({
  itemId: name,
  name,
  type: "want",
  status: "needs_attention",
  daysSinceLastTended: 10,
  sharedWith: null,
  emphasis: "normal",
  visibility: "now",
  copy: "",
  ...overrides,
});

const shown = (reminders: ReminderResponse[]) => reminders.map(({ itemId }) => ({ id: itemId }));

describe("pickHighlight", () => {
  it("takes the first thing past its rhythm, want or must", () => {
    const surfaceNow = [
      reminder("Pet food", { type: "must", status: "getting_stale" }),
      reminder("Call grandma"),
      reminder("Bed sheets", { type: "must" }),
    ];

    expect(pickHighlight(surfaceNow, shown(surfaceNow))?.name).toBe("Call grandma");
  });

  it("stays quiet when nothing is past its rhythm", () => {
    const surfaceNow = [reminder("Pet food", { status: "getting_stale" })];

    expect(pickHighlight(surfaceNow, shown(surfaceNow))).toBeNull();
  });

  it("names only something shown under the selected life area", () => {
    const surfaceNow = [reminder("call"), reminder("walk")];

    expect(pickHighlight(surfaceNow, [{ id: "walk" }, { id: "stretch" }])?.itemId).toBe("walk");
  });

  it("stays quiet when the selected life area only holds fresh things", () => {
    expect(pickHighlight([reminder("call")], [{ id: "stretch" }])).toBeNull();
  });

  it("returns to the first priority overall when everything is shown again", () => {
    const surfaceNow = [reminder("call"), reminder("walk")];
    const allItems = [{ id: "walk" }, { id: "stretch" }, { id: "call" }];

    expect(pickHighlight(surfaceNow, allItems)?.itemId).toBe("call");
  });
});
