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

function renderSample() {
  return renderToStaticMarkup(
    createElement(I18nProvider, null, createElement(LandingCheckInSample)),
  );
}

function visibleStripDays(markup: string) {
  const cellThenLabel = /<div class="[^"]*">([^<]*)<\/div><div class="[^"]*">([^<]+)<\/div>/g;
  return [...markup.matchAll(cellThenLabel)].map(([, count, label]) => [label, count]);
}

describe("landing Check In sample", () => {
  it("describes the same walks in the strip, its text equivalent, and the observation", () => {
    const markup = renderSample();

    expect(markup).toContain('aria-label="Walks with Maya by weekday. Wednesday: 1, Saturday: 3."');
    expect(markup).toContain("3 of your 4 walks together were on a Saturday.");
  });

  it("shows Monday to Sunday with counts only on days that had a walk", () => {
    expect(visibleStripDays(renderSample())).toEqual([
      ["Mon", ""],
      ["Tue", ""],
      ["Wed", "1"],
      ["Thu", ""],
      ["Fri", ""],
      ["Sat", "3"],
      ["Sun", ""],
    ]);
  });

  it("keeps Saturday the busiest day, as the observation says in both languages", () => {
    const busiestDay = [...SAMPLE_WALKS_BY_WEEKDAY].sort((a, b) => b.count - a.count)[0];

    expect(busiestDay.weekday).toBe(SATURDAY);
    expect(dictionaries.en["landing.checkIn.sample.observation"]).toContain("Saturday");
    expect(dictionaries.sr["landing.checkIn.sample.observation"]).toContain("subotom");
  });
});
