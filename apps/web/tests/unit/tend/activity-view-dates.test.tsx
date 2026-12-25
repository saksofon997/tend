import { afterAll, beforeAll, expect, it, setSystemTime } from "bun:test";
import type { ActivityEntryResponse } from "@/lib/activity/serialize";
import { activityFilterBounds } from "@/lib/activity/validation";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

const hostTimeZone = process.env.TZ;
const accountTimeZone = "Europe/Belgrade";
const lateSaturdayUtc: ActivityEntryResponse = {
  id: "event-1",
  itemId: "item-1",
  itemName: "Water plants",
  itemType: "want",
  tendedAt: "2026-01-10T23:30:00.000Z",
  createdAt: "2026-01-10T23:30:00.000Z",
};
const activityRequests: string[] = [];

async function fakeApi(input: RequestInfo | URL) {
  const url = new URL(String(input), "http://localhost");
  if (url.pathname !== "/api/v1/activity") {
    return new Response("{}", { status: 404 });
  }

  activityRequests.push(url.search);
  const { from, to } = activityFilterBounds(
    url.searchParams.get("from") ?? undefined,
    url.searchParams.get("to") ?? undefined,
    accountTimeZone,
  );
  const tendedAt = new Date(lateSaturdayUtc.tendedAt);
  const matches = (!from || tendedAt >= from) && (!to || tendedAt <= to);
  return Response.json({ events: matches ? [lateSaturdayUtc] : [], timezone: accountTimeZone });
}

beforeAll(() => {
  GlobalRegistrator.register({ url: "http://localhost/history" });
  process.env.TZ = "UTC";
  setSystemTime(new Date("2026-01-10T23:45:00.000Z"));
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, fetch: fakeApi });
});

afterAll(async () => {
  setSystemTime();
  process.env.TZ = hostTimeZone ?? "Etc/UTC";
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
  await GlobalRegistrator.unregister();
});

it("keeps Belgrade's Sunday from the filter through to the edit form on a UTC device", async () => {
  const { act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { AppRouterContext } = await import(
    "next/dist/shared/lib/app-router-context.shared-runtime"
  );
  const { I18nProvider } = await import("@/lib/i18n/client");
  const { ActivityView } = await import("@/components/tend/activity-view");

  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  const router = {
    back() {},
    forward() {},
    prefetch() {},
    push() {},
    refresh() {},
    replace() {},
  };

  function find(selector: string) {
    const element = document.querySelector<HTMLElement>(selector);
    if (!element) {
      throw new Error(`Missing ${selector}`);
    }
    return element;
  }

  async function click(selector: string) {
    await act(async () => {
      find(selector).click();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  }

  await act(async () => {
    root.render(
      <AppRouterContext.Provider value={router}>
        <I18nProvider>
          <ActivityView
            user={{ displayName: "Test" }}
            initialEvents={[]}
            initialTimeZone={accountTimeZone}
          />
        </I18nProvider>
      </AppRouterContext.Provider>,
    );
  });

  const sunday = '[data-day="2026-01-11"] button';
  await click("#activity-search-from");
  expect(find(sunday).hasAttribute("disabled")).toBe(false);
  await click(sunday);
  await click("#activity-search-to");
  expect(find(sunday).hasAttribute("disabled")).toBe(false);
  await click(sunday);

  expect(activityRequests.at(-1)).toBe("?from=2026-01-11&to=2026-01-11");
  expect(find("section h2[id='activity-week-2026-01-11']").textContent).toBe("This week");
  expect(find("time").textContent).toBe("Jan 11, 2026");

  await click('[aria-label="Edit tended date for Water plants"]');
  expect(find("#activity-date-event-1").textContent).toBe("Jan 11, 2026");
  await click("#activity-date-event-1");
  expect(find('[data-day="2026-01-11"]').getAttribute("aria-selected")).toBe("true");

  await act(async () => root.unmount());
  container.remove();
});
