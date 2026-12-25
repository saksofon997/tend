import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import "../helpers/nativeModuleMocks";
import { TendApi } from "@api/tendApi";
import { storage } from "@utils/storage";
import { deviceTimeZone, syncDefaultTimezone } from "../../src/utils/timezone";

describe("deviceTimeZone", () => {
  it("returns a non-empty timezone name", () => {
    expect(deviceTimeZone().length).toBeGreaterThan(0);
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
