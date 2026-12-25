import { describe, expect, it } from "bun:test";
import { dictionaries, en, sr } from "@/lib/i18n/dictionaries";

describe("web i18n dictionaries", () => {
  it("keeps Serbian keys aligned with English", () => {
    expect(Object.keys(sr).sort()).toEqual(Object.keys(en).sort());
  });

  it("positions the landing page as a calm companion, not a to-do app", () => {
    expect(dictionaries.en["landing.title"]).toBe("A safe place to tend what keeps you well");
    expect(dictionaries.en["landing.subtitle"]).toContain("without turning them into a to-do list");
    expect(dictionaries.en["landing.ritual.intro"]).toContain("No streaks, no overdue labels");
  });

  it("includes Serbian shell and landing copy", () => {
    expect(dictionaries.sr["nav.home"]).toBe("Početna");
    expect(dictionaries.sr["nav.reflections"]).toBe("Osvrti");
    expect(dictionaries.en["reflections.title"]).toBe("Reflections");
    expect(dictionaries.en["nav.activity"]).toBe("History");
    expect(dictionaries.en["activity.title"]).toBe("History");
    expect(dictionaries.sr["nav.activity"]).toBe("Istorija");
    expect(dictionaries.sr["activity.empty.title"]).toBe("Još nema zabeleženog tendovanja");
    expect(dictionaries.sr["activity.search.title"]).toBe("Pronađi tend");
    expect(dictionaries.sr["activity.search.namePlaceholder"]).toBe("Pretraži tend");
    expect(dictionaries.sr["activity.empty.filtered.title"]).toBe("Ništa ne odgovara toj pretrazi");
    expect(dictionaries.en["footer.appInBeta"]).toBe("App in beta");
    expect(dictionaries.sr["footer.appInBeta"]).toBe("Aplikacija u beti");
    expect(dictionaries.en["checkIn.openActivity"]).toBe("History");
    expect(dictionaries.en["reflections.subtitle"]).toContain("today's page");
    expect(dictionaries.en["landing.checkIn.preview.imageLabel"]).toBe(
      "Preview of the Tend Check In screen",
    );
    expect(dictionaries.sr["landing.checkIn.preview.item"]).toBe("Večernje osmišljavanje");
  });

  it("includes Serbian promo and item action copy", () => {
    expect(dictionaries.sr["promo.remember.title"]).toBe(
      "Stvari koje se zapostave, zapamćene nežno.",
    );
    expect(dictionaries.sr["items.markTended"]).toBe("Označi kao pobrinuto");
    expect(dictionaries.en["items.markTendedFor"]).toBe("Mark tended: {{name}}");
    expect(dictionaries.sr["items.markTendedFor"]).toBe("Označi kao pobrinuto: {{name}}");
    expect(dictionaries.en["items.markTendedUpdatingFor"]).toBe("Updating…: {{name}}");
    expect(dictionaries.sr["items.markTendedUpdatingFor"]).toBe("Čuvanje…: {{name}}");
    expect(dictionaries.en["items.markTendedConfirmedFor"]).toBe("Tended: {{name}}");
    expect(dictionaries.sr["items.markTendedConfirmedFor"]).toBe("Pobrinuto: {{name}}");
    expect(dictionaries.sr["items.lastActivityPrefix"]).toBe("Poslednji put pobrinuto");
    expect(dictionaries.en["auth.forgotPassword.link"]).toBe("Forgot password?");
    expect(dictionaries.sr["auth.forgotPassword.link"]).toBe("Zaboravljena lozinka?");
    expect(dictionaries.en["email.passwordReset.subject"]).toBe("Reset your Tend password");
    expect(dictionaries.sr["email.passwordReset.action"]).toBe("Izaberi novu lozinku");
  });

  it("translates status labels", () => {
    expect(dictionaries.en["status.fresh"]).toBe("Fresh");
    expect(dictionaries.en["status.gettingStale"]).toBe("Getting stale");
    expect(dictionaries.en["status.needsAttention"]).toBe("Needs attention");
    expect(dictionaries.sr["status.fresh"]).toBe("Sveže");
    expect(dictionaries.sr["status.gettingStale"]).toBe("Zapostavljeno");
    expect(dictionaries.sr["status.needsAttention"]).toBe("Traži pažnju");
  });
});
