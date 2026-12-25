import { describe, expect, it } from "bun:test";
import { ITEM_NAME_MAX_LENGTH, todayDateInputValue } from "../../src/constants";
import { t } from "../../src/i18n";
import { validateItemForm } from "../../src/utils/itemFormValidation";

describe("validateItemForm", () => {
  const todayDate = todayDateInputValue(new Date("2026-06-17T12:00:00.000Z"));

  it("returns null for valid values", () => {
    expect(
      validateItemForm(
        {
          name: "Water plants",
          type: "want",
          rhythmDays: 7,
          lifeArea: null,
          lastTendedDate: todayDate,
          sharedWithEmail: "",
        },
        todayDate,
      ),
    ).toBeNull();
  });

  it("requires a name", () => {
    expect(
      validateItemForm(
        {
          name: "   ",
          type: "want",
          rhythmDays: 7,
          lifeArea: null,
          lastTendedDate: todayDate,
          sharedWithEmail: "",
        },
        todayDate,
      ),
    ).toEqual({ name: t("errors.item.nameRequired") });
  });

  it("rejects names over the max length", () => {
    expect(
      validateItemForm(
        {
          name: "x".repeat(ITEM_NAME_MAX_LENGTH + 1),
          type: "want",
          rhythmDays: 7,
          lifeArea: null,
          lastTendedDate: todayDate,
          sharedWithEmail: "",
        },
        todayDate,
      ),
    ).toEqual({
      name: t("errors.item.nameTooLong", { max: ITEM_NAME_MAX_LENGTH }),
    });
  });

  it("rejects future last tended dates", () => {
    expect(
      validateItemForm(
        {
          name: "Water plants",
          type: "want",
          rhythmDays: 7,
          lifeArea: null,
          lastTendedDate: "2099-01-01",
          sharedWithEmail: "",
        },
        todayDate,
      ),
    ).toEqual({ lastTendedDate: t("errors.item.lastTendedFuture") });
  });

  it("rejects invalid rhythm days", () => {
    expect(
      validateItemForm(
        {
          name: "Water plants",
          type: "want",
          rhythmDays: 0,
          lifeArea: null,
          lastTendedDate: todayDate,
          sharedWithEmail: "",
        },
        todayDate,
      ),
    ).toEqual({ rhythmDays: t("errors.item.rhythmMin") });
  });

  it("rejects invalid friend emails", () => {
    expect(
      validateItemForm(
        {
          name: "Dinner",
          type: "want",
          rhythmDays: 14,
          lifeArea: "relationships",
          lastTendedDate: todayDate,
          sharedWithEmail: "not-an-email",
        },
        todayDate,
      ),
    ).toEqual({ sharedWithEmail: t("errors.item.friendEmailInvalid") });
  });

  it("accepts a blank last tended date only when it is optional", () => {
    const values = {
      name: "Water plants",
      type: "want" as const,
      rhythmDays: 7,
      lifeArea: null,
      lastTendedDate: "",
      sharedWithEmail: "",
    };

    expect(validateItemForm(values, todayDate)).toEqual({
      lastTendedDate: t("errors.item.lastTendedRequired"),
    });
    expect(validateItemForm(values, todayDate, { lastTendedOptional: true })).toBeNull();
  });
});
