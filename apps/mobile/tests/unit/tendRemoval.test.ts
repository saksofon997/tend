import { afterEach, describe, expect, it } from "bun:test";
import { setLocale } from "../../src/i18n";
import {
  dayRemovalCopy,
  removalButtons,
  tendEventRows,
  tendRemovalCopy,
} from "../../src/utils/tendRemoval";

function event(id: string, tendedAt: string) {
  return { id, tendedAt } as Parameters<typeof tendEventRows>[0][number];
}

afterEach(() => setLocale("en"));

describe("tendEventRows", () => {
  it("tells two tends on one day apart by time", () => {
    const rows = tendEventRows(
      [event("a", "2026-05-01T18:30:00.000Z"), event("b", "2026-05-01T08:05:00.000Z")],
      "UTC",
    );

    expect(rows.map((row) => row.when)).toEqual([
      "May 1, 2026 at 6:30 PM",
      "May 1, 2026 at 8:05 AM",
    ]);
    expect(rows.every((row) => row.keepsDay)).toBe(true);
  });

  it("leaves the time out when the day has one tend", () => {
    const [row] = tendEventRows([event("a", "2026-05-01T12:00:00.000Z")], "UTC");

    expect(row).toMatchObject({ label: "May 1, 2026", keepsDay: false });
  });

  it("shows seconds when two tends share a minute", () => {
    const rows = tendEventRows(
      [event("a", "2026-05-01T08:05:10.000Z"), event("b", "2026-05-01T08:05:40.000Z")],
      "UTC",
    );

    expect(rows.map((row) => row.when)).toEqual([
      "May 1, 2026 at 8:05:10 AM",
      "May 1, 2026 at 8:05:40 AM",
    ]);
  });

  it("uses the account time zone for the day and time", () => {
    const [row] = tendEventRows([event("a", "2026-05-01T23:30:00.000Z")], "Europe/Belgrade", {
      "2026-05-02": 2,
    });

    expect(row?.when).toBe("May 2, 2026 at 1:30 AM");
  });
});

describe("removal copy", () => {
  it("states the date and count for a whole day", () => {
    const copy = dayRemovalCopy("2026-05-01", 2);

    expect(copy.message).toStartWith("All 2 tends logged on May 1, 2026 will be removed.");
    expect(copy.accessibilityLabel).toBe("Remove all 2 tends on May 1, 2026");
    expect(copy.confirmLabel).toBe("Remove day");
  });

  it("uses singular wording for a day with one tend", () => {
    expect(dayRemovalCopy("2026-05-01", 1).message).toStartWith(
      "The only tend logged on May 1, 2026",
    );
  });

  it("still names the date when the server sends no count", () => {
    const copy = dayRemovalCopy("2026-05-01", undefined);

    expect(copy.message).toStartWith("Everything logged on May 1, 2026");
    expect(copy.accessibilityLabel).toBe("Remove the whole day, May 1, 2026");
  });

  it("scopes a single removal to one tend", () => {
    const copy = tendRemovalCopy({ when: "May 1, 2026 at 8:05 AM", keepsDay: true });

    expect(copy.title).toBe("Remove this tend?");
    expect(copy.message).toContain("Other tends that day stay.");
    expect(copy.confirmLabel).toBe("Remove tend");
    expect(copy.accessibilityLabel).toBe("Remove the tend on May 1, 2026 at 8:05 AM");
  });

  it("gives the count and date in Serbian", () => {
    setLocale("sr");

    expect(dayRemovalCopy("2026-05-01", 2).message).toStartWith(
      "Broj zapisa za 1. maj 2026 koji se uklanjaju: 2.",
    );
  });
});

describe("removalButtons", () => {
  it("removes only from the confirm button, never from cancel", () => {
    let removals = 0;
    const [cancel, confirm] = removalButtons("Remove day", () => {
      removals += 1;
    });

    expect(cancel).toEqual({ text: "Cancel", style: "cancel" });
    expect(removals).toBe(0);
    confirm?.onPress?.();
    expect(removals).toBe(1);
  });
});
