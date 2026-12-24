import { describe, expect, it } from "bun:test";
import type { TendApi } from "../../src/services/tendApi";
import { deviceTimeZone, loadAccountTimeZone } from "../../src/utils/timezone";

function apiWithTimeZone(timezone: string) {
  const state = { timezone };
  return {
    getSettings: async () => ({ settings: { ...state } }),
    saveSettings: async (body: { timezone: string }) => {
      state.timezone = body.timezone;
      return { settings: { ...state } };
    },
  } as unknown as TendApi;
}

describe("deviceTimeZone", () => {
  it("returns a non-empty timezone name", () => {
    expect(deviceTimeZone().length).toBeGreaterThan(0);
  });
});

describe("loadAccountTimeZone", () => {
  it("uses the saved zone even when the device is elsewhere", async () => {
    expect(await loadAccountTimeZone(apiWithTimeZone("Pacific/Auckland"))).toBe("Pacific/Auckland");
  });

  it("saves the device zone first when the account still has the default", async () => {
    expect(await loadAccountTimeZone(apiWithTimeZone("UTC"))).toBe(deviceTimeZone());
  });

  it("falls back to UTC, as the server does, for an unknown zone", async () => {
    expect(await loadAccountTimeZone(apiWithTimeZone("Not/AZone"))).toBe("UTC");
  });

  it("rejects when settings cannot be reached", async () => {
    const api = {
      getSettings: async () => {
        throw new Error("offline");
      },
    } as unknown as TendApi;
    await expect(loadAccountTimeZone(api)).rejects.toThrow("offline");
  });
});
