import { describe, expect, it } from "bun:test";
import {
  LANDING_EXAMPLE_ITEM,
  LandingHomeExample,
} from "@/components/marketing/landing-home-example";
import { I18nProvider } from "@/lib/i18n/client";
import { computeStatus } from "@tend/domain";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const markup = renderToStaticMarkup(
  createElement(I18nProvider, null, createElement(LandingHomeExample)),
);

describe("landing Home example", () => {
  it("shows the status Tend would derive from the sample's rhythm", () => {
    const now = new Date("2026-06-15T12:00:00Z");
    const lastTendedAt = new Date(now);
    lastTendedAt.setUTCDate(now.getUTCDate() - LANDING_EXAMPLE_ITEM.daysSinceLastTended);

    expect(
      computeStatus({
        lastTendedAt,
        rhythmDays: LANDING_EXAMPLE_ITEM.rhythmDays,
        now,
        timeZone: "UTC",
      }),
    ).toBe(LANDING_EXAMPLE_ITEM.status);
  });

  it("shows the ritual, its rhythm, when it was last tended and why it surfaced", () => {
    for (const text of [
      "Needs attention",
      "Long walk",
      "Every 7 days",
      "9 days ago",
      "Last tended 9 days ago, a little longer than its usual rhythm.",
    ]) {
      expect(markup).toContain(text);
    }
  });

  it("offers nothing to click, because it is only an example", () => {
    expect(markup).not.toMatch(/<(a|button|input)\b|tabindex|role="button"/i);
  });
});
