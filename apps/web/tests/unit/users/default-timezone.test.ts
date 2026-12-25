import { afterEach, describe, expect, it } from "bun:test";
import { adoptDefaultTimeZone } from "@/lib/users/default-timezone";

const originalFetch = globalThis.fetch;

function serveSettings(timezone: string, saveStatus = 200) {
  const saved: string[] = [];
  globalThis.fetch = (async (_url: string, init?: RequestInit) => {
    if (init?.method === "PUT") {
      saved.push((JSON.parse(String(init.body)) as { timezone: string }).timezone);
      return Response.json({}, { status: saveStatus });
    }
    return Response.json({ settings: { timezone } });
  }) as unknown as typeof fetch;
  return saved;
}

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("adoptDefaultTimeZone", () => {
  it("keeps a saved zone when the device is elsewhere", async () => {
    const saved = serveSettings("Pacific/Auckland");
    expect(await adoptDefaultTimeZone("America/Los_Angeles")).toEqual({
      timeZone: "Pacific/Auckland",
      changed: false,
    });
    expect(saved).toEqual([]);
  });

  it("saves the device zone on an account that still has the default", async () => {
    const saved = serveSettings("UTC");
    expect(await adoptDefaultTimeZone("America/Los_Angeles")).toEqual({
      timeZone: "America/Los_Angeles",
      changed: true,
    });
    expect(saved).toEqual(["America/Los_Angeles"]);
  });

  it("rejects when the zone cannot be saved, so no item is created in the wrong one", async () => {
    serveSettings("UTC", 500);
    await expect(adoptDefaultTimeZone("America/Los_Angeles")).rejects.toThrow();
  });
});
