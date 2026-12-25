import { describe, expect, it } from "bun:test";
import { t } from "../../src/i18n";
import {
  getItemFormErrorFeedback,
  getItemFormOptionsSummary,
} from "../../src/utils/itemFormFeedback";
import { validateItemForm } from "../../src/utils/itemFormValidation";

const today = "2026-06-17";
const draft = {
  name: "Dinner",
  type: "want",
  rhythmDays: 14,
  lifeArea: null,
  lastTendedDate: today,
  sharedWithEmail: "",
} as const;

describe("item form error feedback", () => {
  it("reveals a collapsed email error and targets it without editing the draft", () => {
    const values = Object.freeze({ ...draft, sharedWithEmail: "bad-email" });

    expect(getItemFormErrorFeedback(validateItemForm(values, today))).toEqual({
      firstError: { field: "sharedWithEmail", message: t("errors.item.friendEmailInvalid") },
      revealOptions: true,
    });
    expect(values.sharedWithEmail).toBe("bad-email");
    expect(
      getItemFormErrorFeedback(
        validateItemForm({ ...values, sharedWithEmail: "friend@example.com" }, today),
      ),
    ).toBeNull();
  });

  it("targets the first error in screen order and still reveals optional errors", () => {
    const errors = validateItemForm({ ...draft, rhythmDays: 0, lastTendedDate: "" }, today);

    expect(getItemFormErrorFeedback(errors)).toEqual({
      firstError: { field: "rhythmDays", message: t("errors.item.rhythmMin") },
      revealOptions: true,
    });
  });

  it("keeps optional fields collapsed for required field errors alone", () => {
    expect(getItemFormErrorFeedback(validateItemForm({ ...draft, name: "" }, today))).toEqual({
      firstError: { field: "name", message: t("errors.item.nameRequired") },
      revealOptions: false,
    });
  });

  it("targets the date before the friend email when both need correction", () => {
    const errors = validateItemForm({ ...draft, lastTendedDate: "", sharedWithEmail: "x" }, today);

    expect(getItemFormErrorFeedback(errors)?.firstError).toEqual({
      field: "lastTendedDate",
      message: t("errors.item.lastTendedRequired"),
    });
  });
});

describe("collapsed item form summary", () => {
  it("omits defaults and whitespace-only email", () => {
    expect(getItemFormOptionsSummary({ ...draft, sharedWithEmail: "   " }, today)).toBe("");
  });

  it("summarizes selected options without displaying the friend email", () => {
    expect(
      getItemFormOptionsSummary(
        {
          ...draft,
          lifeArea: "relationships",
          lastTendedDate: "2026-06-16",
          sharedWithEmail: "bad-email",
        },
        today,
      ),
    ).toBe("Relationships · Last tended Jun 16, 2026 · Friend email entered");
  });
});
