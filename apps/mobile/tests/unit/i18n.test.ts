import { describe, expect, it } from "bun:test";
import { LOCALE_OPTIONS, getLocale, setLocale, t } from "../../src/i18n";
import { en } from "../../src/i18n/en";
import { sr } from "../../src/i18n/sr";

describe("mobile i18n", () => {
  it("keeps Serbian keys aligned with English", () => {
    expect(Object.keys(sr).sort()).toEqual(Object.keys(en).sort());
  });

  it("uses web-aligned status labels", () => {
    setLocale("en");
    expect(t("status.fresh")).toBe("Fresh");
    expect(t("sections.lookingGood")).toBe("Looking good");
  });

  it("uses web-aligned empty state copy", () => {
    setLocale("en");
    expect(t("home.empty.title")).toBe("Nothing to tend yet");
    expect(t("activity.empty.title")).toBe("No tending logged yet");
    expect(t("reflections.title")).toBe("Reflections");
    expect(t("nav.reflections")).toBe("Reflections");
    expect(t("nav.activity")).toBe("History");
    expect(t("activity.title")).toBe("History");
    expect(t("activity.empty.filtered.title")).toBe("Nothing matches that look-up");
  });

  it("uses web-aligned add item copy", () => {
    setLocale("en");
    expect(t("items.add.suggestions.button")).toBe("Need ideas?");
    expect(t("items.add.type.must.hint")).toBe(
      "Use must sparingly for things that truly cannot drift.",
    );
    expect(t("items.add.rhythm.custom")).toBe("Custom");
    expect(t("items.add.sharedWith.helper")).toBe("Optional. Enter the email they use for Tend.");
  });

  it("uses product-facing notification setting success copy", () => {
    setLocale("en");
    expect(t("settings.notifications.enabled")).toBe("Tend can send reminders to this phone.");
    expect(t("settings.notifications.disabled")).toBe("Reminders are off on this phone.");
    expect(t("settings.notifications.on")).toBe("On");
    expect(t("settings.notifications.off")).toBe("Off");
    expect(t("settings.availability.button")).toBe("Set availability");
  });

  it("uses web-aligned onboarding copy", () => {
    setLocale("en");
    expect(t("onboarding.welcome.title")).toBe("Welcome to Tend");
    expect(t("onboarding.choose.title")).toBe("What would feel good to tend first?");
    expect(t("onboarding.choose.description")).toBe(
      "Write your own, pick a suggestion, or skip and look around first.",
    );
    expect(t("onboarding.preset.title")).toBe("Pick a suggestion");
    expect(t("onboarding.form.save")).toBe("Save and continue");
  });

  it("lists English and Serbian for the start-screen language switch", () => {
    setLocale("en");
    expect(LOCALE_OPTIONS.map((option) => option.value)).toEqual(["en", "sr"]);
    expect(t("language.label")).toBe("Language");
  });

  it("translates forgot-password copy", () => {
    setLocale("en");
    expect(t("auth.forgotPassword.link")).toBe("Forgot password?");
    expect(t("auth.resetPassword.title")).toBe("Choose a new password");

    setLocale("sr");
    expect(t("auth.forgotPassword.link")).toBe("Zaboravljena lozinka?");
    setLocale("en");
  });

  it("switches to Serbian copy", () => {
    setLocale("sr");

    expect(getLocale()).toBe("sr");
    expect(t("activity.search.title")).toBe("Pronađi tend");
    expect(t("activity.search.namePlaceholder")).toBe("Pretraži tend");

    setLocale("en");
  });

  it("explains reversed activity dates in English and Serbian", () => {
    setLocale("en");
    expect(t("activity.search.reversedDates")).toBe(
      "That date range is reversed. Set From on or before To.",
    );

    setLocale("sr");
    expect(t("activity.search.reversedDates")).toBe(
      "Opseg datuma je obrnut. Podesi Od na ili pre Do.",
    );

    setLocale("en");
  });

  it("translates availability day labels", () => {
    setLocale("sr");
    expect(t("availability.day.monday")).toBe("Ponedeljak");
    expect(t("availability.day.sunday")).toBe("Nedelja");

    setLocale("en");
  });
});
