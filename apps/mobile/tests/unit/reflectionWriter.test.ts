import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { TendApi } from "@api/tendApi";

const DATE = "2026-08-26";
const realFetch = globalThis.fetch;

interface SentWrite {
  cookie: string | undefined;
  body: string;
  order: { writerId: string; revision: number };
}

describe("mobile reflection writes", () => {
  let writes: SentWrite[];
  let settleFirst: PromiseWithResolvers<void>;

  beforeEach(() => {
    writes = [];
    settleFirst = Promise.withResolvers<void>();
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      const payload = init.body ? JSON.parse(String(init.body)) : {};
      if (url.endsWith("/auth/login")) {
        return Response.json(
          { user: {} },
          { headers: { "set-cookie": `tend_session=${payload.email}; Path=/` } },
        );
      }
      if (init.method === "PUT") {
        const headers = init.headers as Record<string, string>;
        writes.push({ cookie: headers.Cookie, ...payload });
        if (writes.length === 1) {
          await settleFirst.promise;
        }
      }
      return Response.json({ entry: null });
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it("does not send a queued draft with the next account's session", async () => {
    const api = await TendApi.load();
    await api.login("a", "password");
    const first = api.reflectionWriter.write(DATE, "first");
    const queued = api.reflectionWriter.write(DATE, "second").catch((error: unknown) => error);

    await api.logout();
    await api.login("b", "password");
    settleFirst.resolve();
    await first;
    expect(await queued).toBeInstanceOf(Error);
    await api.reflectionWriter.write(DATE, "from b");

    expect(writes.map(({ cookie, body }) => [cookie, body])).toEqual([
      ["tend_session=a", "first"],
      ["tend_session=b", "from b"],
    ]);
  });

  it("sends a higher revision after a write whose outcome is unknown", async () => {
    const api = await TendApi.load();
    await api.login("a", "password");
    const first = api.reflectionWriter.write(DATE, "first").catch((error: unknown) => error);
    const cleared = api.reflectionWriter.write(DATE, "");

    settleFirst.reject(new DOMException("Aborted", "AbortError"));
    expect(await first).toBeInstanceOf(Error);
    await cleared;

    expect(writes.map(({ body, order }) => [body, order.revision])).toEqual([
      ["first", 1],
      ["", 2],
    ]);
    expect(writes[1]?.order.writerId).toBe(writes[0]?.order.writerId);
  });
});
