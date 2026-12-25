import { afterEach, describe, expect, it } from "bun:test";
import type { TendPreset } from "@tend/domain";
import { setLocale } from "../../src/i18n";
import type { ItemFormValues } from "../../src/utils/itemFormValidation";
import {
  editedFieldsReplacedBy,
  replacementMessage,
  suggestedFields,
} from "../../src/utils/presetSuggestion";

const blank: ItemFormValues = {
  name: "",
  type: "want",
  rhythmDays: 7,
  lifeArea: null,
  lastTendedDate: "2026-06-17",
  sharedWithEmail: "",
};
const eyeExam: TendPreset = {
  name: "Eye exam",
  type: "must",
  rhythmDays: 365,
  lifeArea: "health",
};
const walk: TendPreset = { name: "Long walk", type: "want", rhythmDays: 7, lifeArea: "health" };

afterEach(() => setLocale("en"));

describe("choosing a suggestion", () => {
  it("leaves the entered date and sharing email alone", () => {
    const entered = {
      ...blank,
      lastTendedDate: "2026-06-01",
      sharedWithEmail: "friend@example.com",
    };

    expect({ ...entered, ...suggestedFields(eyeExam) }).toEqual({
      name: "Eye exam",
      type: "must",
      rhythmDays: 365,
      lifeArea: "health",
      lastTendedDate: "2026-06-01",
      sharedWithEmail: "friend@example.com",
    });
  });

  it("replaces nothing on an untouched form", () => {
    expect(editedFieldsReplacedBy(suggestedFields(eyeExam), blank, blank)).toEqual([]);
  });

  it("does not count the date or sharing email as replaced", () => {
    const entered = { ...blank, lastTendedDate: "2026-06-01", sharedWithEmail: "a@example.com" };
    expect(editedFieldsReplacedBy(suggestedFields(eyeExam), entered, blank)).toEqual([]);
  });

  it("names every edited field it would overwrite", () => {
    const entered = { ...blank, name: "Optician", rhythmDays: 30, lifeArea: "pets" as const };
    expect(editedFieldsReplacedBy(suggestedFields(eyeExam), entered, blank)).toEqual([
      "name",
      "rhythmDays",
      "lifeArea",
    ]);
  });

  it("ignores edits that already match the suggestion", () => {
    const entered = { ...blank, name: "Eye exam", type: "must" as const };
    expect(editedFieldsReplacedBy(suggestedFields(eyeExam), entered, blank)).toEqual([]);
  });

  it("ignores a name that is only spaces", () => {
    expect(
      editedFieldsReplacedBy(suggestedFields(eyeExam), { ...blank, name: "  " }, blank),
    ).toEqual([]);
  });

  it("swaps one untouched suggestion for another without asking", () => {
    const first = suggestedFields(eyeExam);
    expect(editedFieldsReplacedBy(suggestedFields(walk), { ...blank, ...first }, first)).toEqual(
      [],
    );
  });

  it("asks when a suggestion was edited before choosing another", () => {
    const first = suggestedFields(eyeExam);
    const entered = { ...blank, ...first, rhythmDays: 180 };
    expect(editedFieldsReplacedBy(suggestedFields(walk), entered, first)).toEqual(["rhythmDays"]);
  });
});

describe("replacementMessage", () => {
  it("lists the fields in both languages", () => {
    expect(replacementMessage(["name", "type"])).toContain("Name, Want or must.");
    setLocale("sr");
    expect(replacementMessage(["name", "rhythmDays"])).toContain("Naziv, Ritam.");
  });
});
