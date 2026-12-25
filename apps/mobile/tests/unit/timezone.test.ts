import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import "../helpers/nativeModuleMocks";
import { TendApi } from "@api/tendApi";
import { storage } from "@utils/storage";
import {
  adoptDefaultTimeZone,
  deviceTimeZone,
  loadAccountTimeZone,
  syncDefaultTimezone,
} from "../../src/utils/timezone";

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

describe("adoptDefaultTimeZone", () => {
  it("keeps a saved zone when the device is elsewhere", async () => {
    const api = apiWithTimeZone("Pacific/Auckland");
    expect(await adoptDefaultTimeZone(api, "America/Los_Angeles")).toBe("Pacific/Auckland");
    expect((await api.getSettings()).settings.timezone).toBe("Pacific/Auckland");
  });

  it("saves the device zone on an account that still has the default", async () => {
    const api = apiWithTimeZone("UTC");
    expect(await adoptDefaultTimeZone(api, "America/Los_Angeles")).toBe("America/Los_Angeles");
    expect((await api.getSettings()).settings.timezone).toBe("America/Los_Angeles");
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

afterEach(() => mock.restore());

it("skips background timezone sync when reading its storage flag fails", async () => {
  const api = await TendApi.load();
  spyOn(storage, "getString").mockRejectedValue(new Error("Storage unavailable"));
  const getSettings = spyOn(api, "getSettings");

  await expect(syncDefaultTimezone(api)).resolves.toBeUndefined();

  expect(getSettings).not.toHaveBeenCalled();
});
