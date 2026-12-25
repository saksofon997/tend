import { afterAll, beforeAll, expect, it, mock, spyOn } from "bun:test";
import type { ItemRegularityResponse, ItemResponse } from "@/lib/items/serialize";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

mock.module("next/navigation", () => ({
  useRouter: () => ({ push: () => undefined, refresh: () => undefined }),
}));

const regularity: ItemRegularityResponse = {
  tendedDates: [],
  tendedDayCount: 0,
  tendedDaysThisMonth: 0,
  typicalGapDays: null,
};

const item: ItemResponse = {
  id: "item-1",
  name: "Dinner together",
  type: "want",
  rhythmDays: 14,
  lifeArea: null,
  sharedWith: { id: "friend-b", displayName: "Friend B", email: "b@example.com" },
  canDelete: true,
  lastTendedAt: "2026-06-10T12:00:00.000Z",
  status: "fresh",
  daysSinceLastTended: 1,
  archivedAt: null,
  createdAt: "2026-06-01T12:00:00.000Z",
  updatedAt: "2026-06-10T12:00:00.000Z",
};

const itemSharedWithC: ItemResponse = {
  ...item,
  sharedWith: { id: "friend-c", displayName: "Friend C", email: "c@example.com" },
};

const patches: Record<string, unknown>[] = [];
const pendingRefreshes: Array<(response: Response) => void> = [];
let fetchSpy: ReturnType<typeof spyOn>;

beforeAll(() => {
  GlobalRegistrator.register({ url: "http://localhost/items/item-1" });
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  fetchSpy = spyOn(globalThis, "fetch").mockImplementation((async (
    url: string,
    init?: RequestInit,
  ) => {
    if (url !== "/api/v1/items/item-1") {
      return Response.json({});
    }
    if (init?.method === "PATCH") {
      patches.push(JSON.parse(String(init.body)));
      return Response.json({});
    }
    return new Promise<Response>((resolve) => pendingRefreshes.push(resolve));
  }) as unknown as typeof fetch);
});

afterAll(async () => {
  fetchSpy.mockRestore();
  await GlobalRegistrator.unregister();
});

it("does not send the old friend's email when the item refreshes while the edit form is open", async () => {
  const { act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { I18nProvider } = await import("@/lib/i18n/client");
  const { ItemDetailView } = await import("@/components/tend/item-detail-view");
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);

  function find<T extends Element>(selector: string): T {
    const element = container.querySelector<T>(selector);
    if (!element) {
      throw new Error(`Expected ${selector}`);
    }
    return element;
  }

  const openEditForm = () =>
    act(async () => find<HTMLButtonElement>('button[aria-label="Edit item"]').click());
  const save = () =>
    act(async () => {
      find("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });

  await act(async () => {
    root.render(
      <I18nProvider>
        <ItemDetailView
          user={{ displayName: "Owner" }}
          initialItem={item}
          initialEvents={[]}
          initialRegularity={regularity}
          timeZone="UTC"
        />
      </I18nProvider>,
    );
  });

  await openEditForm();
  await act(async () => {
    const input = find<HTMLInputElement>("#item-shared-with");
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(
      input,
      "c@example.com",
    );
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await save();
  expect(patches.at(-1)).toMatchObject({ sharedWithEmail: "c@example.com" });
  expect(pendingRefreshes).toHaveLength(1);

  await openEditForm();
  await act(async () => {
    pendingRefreshes[0]?.(Response.json({ item: itemSharedWithC, recentEvents: [], regularity }));
  });
  await save();

  expect(patches).toHaveLength(2);
  expect(patches[1]).not.toHaveProperty("sharedWithEmail");

  await act(async () => root.unmount());
});
