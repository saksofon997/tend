import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import {
  listReflections,
  reflectionAutosaveFor,
  saveReflectionsOnLeave,
} from "@/lib/reflections/autosave";

const DAY = "2026-09-20";

class FakePage extends EventTarget {
  visibilityState: DocumentVisibilityState = "visible";
}

describe("leaving reflections before autosave runs", () => {
  const stored = new Map<string, string>();
  const requests: RequestInit[] = [];
  let online = true;
  let fetchSpy: ReturnType<typeof spyOn>;

  beforeEach(() => {
    stored.clear();
    requests.length = 0;
    online = true;
    fetchSpy = spyOn(globalThis, "fetch").mockImplementation((async (
      url: string,
      init?: RequestInit,
    ) => {
      if (init?.method !== "PUT") {
        return Response.json({
          entries: [...stored].map(([entryDate, body]) => ({ entryDate, body })),
        });
      }
      requests.push(init);
      if (!online) {
        throw new TypeError("Failed to fetch");
      }
      stored.set(url.split("/").at(-1) ?? "", JSON.parse(String(init.body)).body);
      return Response.json({ entry: null });
    }) as unknown as typeof fetch);
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  function openReflections() {
    const autosave = reflectionAutosaveFor("user-a");
    const page = new FakePage();
    const browserWindow = new EventTarget();
    const leave = saveReflectionsOnLeave(
      autosave,
      page as unknown as Document,
      browserWindow as unknown as Window,
    );
    return { autosave, page, browserWindow, leave };
  }

  it("keeps the last sentence when the route changes within the autosave delay", async () => {
    const { autosave, leave } = openReflections();
    autosave.edit(DAY, "One last sentence.");
    leave();
    await autosave.settled();

    expect(await listReflections("user-a")).toMatchObject([
      { entryDate: DAY, body: "One last sentence." },
    ]);
    expect(requests[0]?.keepalive).toBe(true);
    expect(new Headers(requests[0]?.headers).get("X-Tend-User-Id")).toBe("user-a");
  });

  it("saves when the tab is hidden or the page is closed", async () => {
    const { autosave, page, browserWindow, leave } = openReflections();

    autosave.edit(DAY, "Hidden");
    page.visibilityState = "hidden";
    page.dispatchEvent(new Event("visibilitychange"));
    await autosave.settled();
    expect(stored.get(DAY)).toBe("Hidden");

    autosave.edit(DAY, "Closed");
    browserWindow.dispatchEvent(new Event("pagehide"));
    await autosave.settled();
    expect(stored.get(DAY)).toBe("Closed");
    leave();
  });

  it("retries a failed draft when the tab becomes visible again", async () => {
    const { autosave, page, leave } = openReflections();
    online = false;
    autosave.edit(DAY, "Written offline");
    autosave.flush();
    await autosave.settled();
    expect(autosave.getSnapshot()).toMatchObject({
      bodies: { [DAY]: "Written offline" },
      saveState: "error",
    });

    online = true;
    page.dispatchEvent(new Event("visibilitychange"));
    await autosave.settled();
    expect(stored.get(DAY)).toBe("Written offline");
    leave();
  });
});
