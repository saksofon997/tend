import { afterAll, beforeAll, expect, it, mock, spyOn } from "bun:test";
import type { ReflectionResponse } from "@/lib/reflections/serialize";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

mock.module("next/navigation", () => ({
  useRouter: () => ({ push: () => undefined, refresh: () => undefined }),
}));

const stored = new Map<string, string>();
let fetchSpy: ReturnType<typeof spyOn>;

beforeAll(() => {
  GlobalRegistrator.register({ url: "http://localhost/reflections" });
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  fetchSpy = spyOn(globalThis, "fetch").mockImplementation((async (
    url: string,
    init?: RequestInit,
  ) => {
    if (init?.method === "PUT") {
      stored.set(url.split("/").at(-1) ?? "", JSON.parse(String(init.body)).body);
      return new Response(JSON.stringify({ entry: null }));
    }
    const entries = [...stored].map(([entryDate, body]) => ({ entryDate, body }));
    return new Response(JSON.stringify({ entries }));
  }) as unknown as typeof fetch);
});

afterAll(async () => {
  fetchSpy.mockRestore();
  await GlobalRegistrator.unregister();
});

it("keeps the last sentence when the route is left before autosave and reopened", async () => {
  const { act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { I18nProvider } = await import("@/lib/i18n/client");
  const { ReflectionsView } = await import("@/components/tend/reflections-view");
  const { todayCalendarDate } = await import("@/lib/reflections/dates");
  const today = todayCalendarDate();
  const staleEntries: ReflectionResponse[] = [];

  async function openRoute() {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    await act(async () => {
      root.render(
        <I18nProvider>
          <ReflectionsView
            user={{ id: "view-user", displayName: "Tester" }}
            initialEntries={staleEntries}
          />
        </I18nProvider>,
      );
    });
    const leaf = container.querySelector<HTMLTextAreaElement>(`#reflection-editor-${today}`);
    if (!leaf) {
      throw new Error("Expected today's leaf");
    }
    return { leaf, leave: () => act(async () => root.unmount()) };
  }

  const first = await openRoute();
  await act(async () => {
    const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
    setValue?.call(first.leaf, "One last sentence.");
    first.leaf.dispatchEvent(new Event("input", { bubbles: true }));
  });
  expect(stored.size).toBe(0);
  await first.leave();
  expect(stored.get(today)).toBe("One last sentence.");

  const reopened = await openRoute();
  expect(reopened.leaf.value).toBe("One last sentence.");
  await reopened.leave();
});
