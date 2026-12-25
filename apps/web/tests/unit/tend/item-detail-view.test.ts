import { describe, expect, it } from "bun:test";
import { ItemDetailView } from "@/components/tend/item-detail-view";
import { I18nProvider } from "@/lib/i18n/client";
import type { ItemResponse } from "@/lib/items/serialize";
import { calendarDateString } from "@tend/domain";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const router = {
  back() {},
  forward() {},
  refresh() {},
  push() {},
  replace() {},
  prefetch() {},
} as ComponentProps<typeof AppRouterContext.Provider>["value"];

const item: ItemResponse = {
  id: "item-1",
  name: "Water plants",
  type: "want",
  rhythmDays: 3,
  lifeArea: null,
  status: "fresh",
  lastTendedAt: null,
  daysSinceLastTended: null,
} as ItemResponse;

function renderWithTendedDates(tendedDates: string[]) {
  const view = createElement(ItemDetailView, {
    user: { displayName: "Alex" },
    initialItem: item,
    initialEvents: [],
    initialRegularity: {
      tendedDates,
      tendedDayCount: tendedDates.length,
      tendedDaysThisMonth: tendedDates.length,
      typicalGapDays: null,
    },
    timeZone: "UTC",
  });

  return renderToStaticMarkup(
    createElement(
      AppRouterContext.Provider,
      { value: router },
      createElement(I18nProvider, null, view),
    ),
  );
}

describe("ItemDetailView selected day", () => {
  it("offers removal for a marked day that the recent events leave out", () => {
    const html = renderWithTendedDates([calendarDateString(new Date(), "UTC")]);

    expect(html).toContain("Remove</button>");
    expect(html).not.toContain("Add this day");
  });

  it("offers to add an unmarked day", () => {
    const html = renderWithTendedDates([]);

    expect(html).toContain("Add this day");
    expect(html).not.toContain("Remove</button>");
  });
});
