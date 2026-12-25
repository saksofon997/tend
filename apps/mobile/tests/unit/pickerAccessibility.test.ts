import { afterEach, describe, expect, it } from "bun:test";
import { setLocale } from "../../src/i18n";
import { dateValueText, pickerTriggerAccessibility } from "../../src/utils/pickerAccessibility";

describe("picker accessibility", () => {
  afterEach(() => setLocale("en"));

  it("announces the selected date after the field label", () => {
    expect(dateValueText("2026-03-05")).toBe("Mar 5, 2026");
  });

  it("announces the selected date over the placeholder", () => {
    expect(dateValueText("2026-03-05", "Any date")).toBe("Mar 5, 2026");
  });

  it("announces the visible placeholder for an empty filter", () => {
    expect(dateValueText("", "Any date")).toBe("Any date");
  });

  it("announces a localized empty state without a placeholder", () => {
    expect(dateValueText("")).toBe("No date selected");
    setLocale("sr");
    expect(dateValueText("")).toBe("Datum nije izabran");
  });

  it("keeps the label, value, and expanded state separate so each is read once", () => {
    expect(pickerTriggerAccessibility("Start time", "18:00", false)).toEqual({
      accessibilityRole: "button",
      accessibilityLabel: "Start time",
      accessibilityValue: { text: "18:00" },
      accessibilityState: { expanded: false },
    });
    expect(pickerTriggerAccessibility("From", "Any date", true).accessibilityState).toEqual({
      expanded: true,
    });
  });
});
