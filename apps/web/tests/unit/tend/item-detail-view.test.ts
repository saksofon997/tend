import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { ItemDetailView } from "@/components/tend/item-detail-view";
import { ItemTendCalendar } from "@/components/tend/item-tend-calendar";
import { I18nProvider } from "@/lib/i18n/client";
import type { ItemResponse } from "@/lib/items/serialize";
import { calendarDateString } from "@tend/domain";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { type ComponentProps, createElement } from "react";
import { type ReactTestRenderer, act, create } from "react-test-renderer";

// The real link updates its own state while prefetching, outside of `act`.
mock.module("next/link", () => ({ default: "a" }));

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

function viewWithTendedDates(tendedDates: string[]) {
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

  return createElement(
    AppRouterContext.Provider,
    { value: router },
    createElement(I18nProvider, null, view),
  );
}

describe("ItemDetailView selected day", () => {
  const today = calendarDateString(new Date(), "UTC");
  const originalFetch = globalThis.fetch;
  let view: ReactTestRenderer | undefined;

  beforeEach(() => {
    Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
    const listeners = { addEventListener() {}, removeEventListener() {} };
    Reflect.set(globalThis, "document", listeners);
    Reflect.set(globalThis, "window", {
      ...listeners,
      localStorage: { getItem: () => null },
      location: { href: "http://localhost/" },
      matchMedia: () => ({ ...listeners, matches: false }),
    });
  });

  afterEach(() => {
    act(() => view?.unmount());
    view = undefined;
    globalThis.fetch = originalFetch;
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "document");
    Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
  });

  function removeButtons() {
    return (view as ReactTestRenderer).root.findAll(
      (node) => node.type === "button" && [node.props.children].flat().includes("Remove"),
    );
  }

  async function confirmRemoval(respond: (url: string, method: string) => Response) {
    const requests: string[] = [];
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      if (!url.startsWith("/api/v1/items/")) {
        return Response.json({});
      }
      requests.push(`${method} ${url}`);
      return respond(url, method);
    }) as unknown as typeof fetch;

    await act(async () => {
      view = create(viewWithTendedDates([today]));
    });
    act(() => removeButtons()[0]?.props.onClick());
    expect(requests).toEqual([]);
    await act(async () => removeButtons().at(-1)?.props.onClick());
    return requests;
  }

  function markedDates() {
    return [...(view as ReactTestRenderer).root.findByType(ItemTendCalendar).props.tendedDates];
  }

  it("offers to add an unmarked day instead of removing it", async () => {
    await act(async () => {
      view = create(viewWithTendedDates([]));
    });

    expect(JSON.stringify((view as ReactTestRenderer).toJSON())).toContain("Add this day");
    expect(removeButtons()).toHaveLength(0);
  });

  it("removes the day only after confirmation, then clears its marker", async () => {
    const requests = await confirmRemoval((_url, method) =>
      method === "DELETE"
        ? Response.json({ item, deletedEvents: 1 })
        : Response.json({
            item,
            recentEvents: [],
            regularity: {
              tendedDates: [],
              tendedDayCount: 0,
              tendedDaysThisMonth: 0,
              typicalGapDays: null,
            },
          }),
    );

    expect(requests).toEqual([
      `DELETE /api/v1/items/item-1/days/${today}`,
      "GET /api/v1/items/item-1",
    ]);
    expect(markedDates()).toEqual([]);
    expect(removeButtons()).toHaveLength(0);
  });

  it("keeps the marker and explains when the removal fails", async () => {
    const requests = await confirmRemoval(() => new Response("Bad gateway", { status: 502 }));

    expect(requests).toEqual([`DELETE /api/v1/items/item-1/days/${today}`]);
    expect(markedDates()).toEqual([today]);
    expect(removeButtons()).toHaveLength(1);
    expect(JSON.stringify((view as ReactTestRenderer).toJSON())).toContain(
      "Could not remove this day. Please try again.",
    );
  });
});
