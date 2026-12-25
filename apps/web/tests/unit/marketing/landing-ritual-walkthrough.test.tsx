import { describe, expect, it } from "bun:test";
import {
  LANDING_RITUAL_EXAMPLE,
  LandingRitualWalkthrough,
} from "@/components/marketing/landing-ritual-walkthrough";
import { I18nProvider } from "@/lib/i18n/client";
import { ALL_PRESETS, computeStatus } from "@tend/domain";
import { renderToStaticMarkup } from "react-dom/server";

describe("landing ritual walkthrough", () => {
  const { rhythmDays, daysSinceLastTended, status } = LANDING_RITUAL_EXAMPLE;
  const now = new Date("2026-03-20T12:00:00Z");
  const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  it("shows the status the app would compute for the example", () => {
    expect(
      computeStatus({
        lastTendedAt: daysAgo(daysSinceLastTended),
        rhythmDays,
        now,
        timeZone: "UTC",
      }),
    ).toBe(status);
    expect(
      computeStatus({ lastTendedAt: daysAgo(rhythmDays + 1), rhythmDays, now, timeZone: "UTC" }),
    ).toBe("needs_attention");
  });

  it("uses the rhythm of the onboarding preset it names", () => {
    expect(ALL_PRESETS.find((preset) => preset.name === "Call parents")?.rhythmDays).toBe(
      rhythmDays,
    );
  });

  it("reads rhythm, status, then tending in order", () => {
    const text = renderToStaticMarkup(
      <I18nProvider>
        <LandingRitualWalkthrough />
      </I18nProvider>,
    ).replace(/<[^>]+>/g, " ");
    const order = [
      "Choose a rhythm",
      "Every 2 weeks",
      "See how it",
      "Getting stale",
      "Last tended 11 days ago",
      "Mark it tended",
      "Fresh",
      "Last tended today",
    ].map((phrase) => text.indexOf(phrase));

    expect(order.every((position) => position >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });
});
