import { afterEach, describe, expect, it } from "bun:test";
import "../helpers/nativeModuleMocks";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

async function removeDayWith(response: Response) {
  const requests: Array<{ url: string; method?: string }> = [];
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    requests.push({ url, method: init?.method });
    return response;
  }) as unknown as typeof fetch;

  const { TendApi } = await import("../../src/services/tendApi");
  const api = await TendApi.load();
  await api.setBaseUrl("http://localhost:3000");
  const result = api.removeItemDay("item-1", "2026-05-01");
  return { requests, result };
}

describe("TendApi.removeItemDay", () => {
  it("removes the whole day in one request", async () => {
    const { requests, result } = await removeDayWith(Response.json({ item: {}, deletedEvents: 3 }));

    expect((await result).deletedEvents).toBe(3);
    expect(requests).toEqual([
      { url: "http://localhost:3000/api/v1/items/item-1/days/2026-05-01", method: "DELETE" },
    ]);
  });

  it("reports a failed removal without retrying", async () => {
    const { requests, result } = await removeDayWith(
      Response.json({ error: "Unavailable" }, { status: 500 }),
    );

    await expect(result).rejects.toThrow("Unavailable");
    expect(requests).toHaveLength(1);
  });
});
