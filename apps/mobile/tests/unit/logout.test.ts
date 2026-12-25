import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { storageState, storageValues } from "../helpers/nativeModuleMocks";

const { TendApi } = await import("@api/tendApi");

const SESSION_KEY = "tend.sessionCookie";
const originalFetch = globalThis.fetch;
let requests = 0;

function stubFetch(respond: () => Promise<Response>) {
  globalThis.fetch = (async () => {
    requests += 1;
    return respond();
  }) as unknown as typeof fetch;
}

describe("logout", () => {
  beforeEach(() => {
    requests = 0;
    storageValues.clear();
    storageValues.set(SESSION_KEY, "auth_session=ana");
    stubFetch(async () =>
      Response.json({ ok: true }, { headers: { "set-cookie": "auth_session=; Path=/" } }),
    );
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    storageState.removeError = null;
    storageValues.clear();
  });

  it("clears the session, including the blank cookie the server returns", async () => {
    const api = await TendApi.load();

    await api.logout();

    expect(api.hasSession).toBe(false);
    expect(storageValues.has(SESSION_KEY)).toBe(false);
  });

  it("clears the session when the server is unreachable", async () => {
    stubFetch(async () => {
      throw new Error("Network request failed");
    });
    const api = await TendApi.load();

    await api.logout();

    expect(api.hasSession).toBe(false);
    expect(storageValues.has(SESSION_KEY)).toBe(false);
  });

  it("keeps the session usable for a retry when storage cannot forget it", async () => {
    const api = await TendApi.load();
    storageState.removeError = new Error("storage unavailable");

    await expect(api.logout()).rejects.toThrow("storage unavailable");
    expect(api.hasSession).toBe(true);
    expect(requests).toBe(0);

    storageState.removeError = null;
    await api.logout();
    expect(api.hasSession).toBe(false);
  });
});
