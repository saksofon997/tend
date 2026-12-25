import { describe, expect, it } from "bun:test";
import {
  LandingCheckInSample,
  SAMPLE_WALKS_BY_WEEKDAY,
} from "@/components/marketing/landing-check-in-sample";
import { I18nProvider } from "@/lib/i18n/client";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const SATURDAY = 6;

describe("landing Check In sample", () => {
  it("describes the same walks in the strip, its text equivalent, and the observation", () => {
    const markup = renderToStaticMarkup(
      createElement(I18nProvider, null, createElement(LandingCheckInSample)),
    );

    expect(markup).toContain('aria-label="Walks with Maya by weekday. Wednesday: 1, Saturday: 3."');
    expect(markup).toContain("3 of your 4 walks together were on a Saturday.");
  });

  it("keeps Saturday the busiest day, as the observation says in both languages", () => {
    const busiestDay = [...SAMPLE_WALKS_BY_WEEKDAY].sort((a, b) => b.count - a.count)[0];

    expect(busiestDay.weekday).toBe(SATURDAY);
    expect(dictionaries.en["landing.checkIn.sample.observation"]).toContain("Saturday");
    expect(dictionaries.sr["landing.checkIn.sample.observation"]).toContain("subotom");
  });
});
