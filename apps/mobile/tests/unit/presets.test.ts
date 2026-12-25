import { afterEach, describe, expect, it } from "bun:test";
import { ALL_PRESETS } from "@tend/domain";
import { ITEM_NAME_MAX_LENGTH } from "../../src/constants";
import { presetLabel, setLocale } from "../../src/i18n";
import { en } from "../../src/i18n/en";
import { sr } from "../../src/i18n/sr";
import { presetFormValues } from "../../src/utils/presets";

const stretch = ALL_PRESETS.find((preset) => preset.name === "Stretch") as (typeof ALL_PRESETS)[0];

describe("preset labels", () => {
  afterEach(() => setLocale("en"));

  it("has English and Serbian copy for every preset", () => {
    for (const { name } of ALL_PRESETS) {
      const key = `preset.${name}` as keyof typeof en;
      expect(en[key]).toBe(name);
      expect(sr[key]).toBeTruthy();
      expect(sr[key]).not.toBe(name);
      expect(sr[key].length).toBeLessThanOrEqual(ITEM_NAME_MAX_LENGTH);
    }
  });

  it("follows the selected language", () => {
    expect(presetLabel("Stretch")).toBe("Stretch");
    setLocale("sr");
    expect(presetLabel("Stretch")).toBe("Istegni se");
  });

  it("prefills the localized name and keeps the preset's settings", () => {
    setLocale("sr");

    expect(presetFormValues(stretch, "2026-06-17")).toEqual({
      name: "Istegni se",
      type: "want",
      rhythmDays: 1,
      lifeArea: "health",
      lastTendedDate: "2026-06-17",
      sharedWithEmail: "",
    });
  });
});
