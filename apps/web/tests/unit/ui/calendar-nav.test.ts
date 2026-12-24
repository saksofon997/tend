import { describe, expect, it } from "bun:test";
import {
  CALENDAR_BUTTON_NEXT_CLASS,
  CALENDAR_BUTTON_PREVIOUS_CLASS,
  CALENDAR_MONTH_CLASS,
  mergeCalendarClassNames,
} from "@/components/ui/calendar";

describe("calendar month navigation", () => {
  it("keeps previous and next month buttons on opposite sides of the caption", () => {
    expect(CALENDAR_MONTH_CLASS).toContain("relative");
    expect(CALENDAR_BUTTON_PREVIOUS_CLASS).toContain("absolute");
    expect(CALENDAR_BUTTON_PREVIOUS_CLASS).toContain("left-0");
    expect(CALENDAR_BUTTON_NEXT_CLASS).toContain("absolute");
    expect(CALENDAR_BUTTON_NEXT_CLASS).toContain("right-0");
  });

  it("does not drop caption-side navigation when a caller restyles the month", () => {
    const merged = mergeCalendarClassNames(
      {
        month: CALENDAR_MONTH_CLASS,
        button_previous: CALENDAR_BUTTON_PREVIOUS_CLASS,
        button_next: CALENDAR_BUTTON_NEXT_CLASS,
      },
      {
        month: "w-full gap-2",
      },
    );

    expect(merged.month).toContain("relative");
    expect(merged.month).toContain("w-full");
    expect(merged.button_previous).toContain("left-0");
    expect(merged.button_next).toContain("right-0");
  });
});
