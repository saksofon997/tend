import { describe, expect, it } from "bun:test";
import { RHYTHM_OPTIONS, isPresetRhythm } from "../../src/constants";
import { setLocale, t } from "../../src/i18n";
import { formatRhythm, rhythmDaysFieldError } from "../../src/utils/rhythm";

describe("rhythm helpers", () => {
  it("detects preset rhythm values", () => {
    expect(isPresetRhythm(7, RHYTHM_OPTIONS)).toBe(true);
    expect(isPresetRhythm(9, RHYTHM_OPTIONS)).toBe(false);
  });

  it("validates rhythm day bounds", () => {
    expect(rhythmDaysFieldError(1)).toBeNull();
    expect(rhythmDaysFieldError(365)).toBeNull();
    expect(rhythmDaysFieldError(0)).toBe(t("errors.item.rhythmMin"));
    expect(rhythmDaysFieldError(366)).toBe(t("errors.item.rhythmMax"));
    expect(rhythmDaysFieldError(7.5)).toBe(t("errors.item.rhythmInteger"));
  });
});

describe("formatRhythm", () => {
  it("formats common English rhythms", () => {
    setLocale("en");
    expect(formatRhythm(1)).toBe("Every day");
    expect(formatRhythm(7)).toBe("Every 7 days");
    expect(formatRhythm(3)).toBe("Every 3 days");
  });

  it("formats Serbian rhythms", () => {
    setLocale("sr");
    expect(formatRhythm(1)).toBe("Svaki dan");
    expect(formatRhythm(7)).toBe("Na svakih 7 dana");
    expect(formatRhythm(3)).toBe("Na svaka 3 dana");
    expect(formatRhythm(21)).toBe("Na svaki 21 dan");
    setLocale("en");
  });
});
