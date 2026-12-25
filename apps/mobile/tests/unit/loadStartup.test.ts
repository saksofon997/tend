import { afterEach, expect, it, mock, spyOn } from "bun:test";
import "../helpers/nativeModuleMocks";
import { ApiError } from "@api/apiError";
import { TendApi } from "@api/tendApi";
import { LOCALE_STORAGE_KEY } from "@i18n";
import { loadStartup } from "@utils/loadStartup";
import { storage } from "@utils/storage";

const user = { id: "u1", email: "alex@example.com", displayName: "Alex" };
const sessionKey = "tend.sessionCookie";

afterEach(() => mock.restore());

for (const failedKey of [LOCALE_STORAGE_KEY, sessionKey]) {
  it(`recovers after a failed startup read of ${failedKey}`, async () => {
    let shouldFail = true;
    const read = spyOn(storage, "getString").mockImplementation(async (key) => {
      if (key === failedKey && shouldFail) {
        throw new Error("Storage unavailable");
      }
      if (key === LOCALE_STORAGE_KEY) {
        return "sr";
      }
      return key === sessionKey ? "saved-session" : null;
    });
    spyOn(TendApi.prototype, "me").mockResolvedValue({ user });
    spyOn(TendApi.prototype, "getOnboardingStatus").mockResolvedValue({
      completed: true,
      onboardingCompletedAt: "2026-01-01T00:00:00Z",
    });
    const onLocaleLoaded = mock();

    expect(await loadStartup(onLocaleLoaded)).toBeNull();
    if (failedKey === LOCALE_STORAGE_KEY) {
      expect(onLocaleLoaded).not.toHaveBeenCalled();
    } else {
      expect(onLocaleLoaded).toHaveBeenCalledWith("sr");
    }

    shouldFail = false;
    const startup = await loadStartup(onLocaleLoaded);

    expect(read.mock.calls.filter(([key]) => key === failedKey)).toHaveLength(2);
    expect(onLocaleLoaded).toHaveBeenCalledWith("sr");
    expect(startup?.api.hasSession).toBe(true);
    expect(startup?.user).toEqual(user);
    expect(startup?.needsOnboarding).toBe(false);
  });
}

it("recovers when clearing a rejected session fails during startup", async () => {
  spyOn(storage, "getString").mockImplementation(async (key) =>
    key === sessionKey ? "saved-session" : null,
  );
  const me = spyOn(TendApi.prototype, "me").mockRejectedValue(new ApiError("Unauthorized", 401));
  spyOn(storage, "remove").mockRejectedValue(new Error("Storage unavailable"));

  expect(await loadStartup(() => {})).toBeNull();

  me.mockResolvedValue({ user });
  spyOn(TendApi.prototype, "getOnboardingStatus").mockResolvedValue({
    completed: false,
    onboardingCompletedAt: null,
  });

  expect(await loadStartup(() => {})).toMatchObject({ user, needsOnboarding: true });
});

it("loads a signed-out client when retry finds no saved session", async () => {
  const read = spyOn(storage, "getString").mockRejectedValue(new Error("Storage unavailable"));
  const me = spyOn(TendApi.prototype, "me");

  expect(await loadStartup(() => {})).toBeNull();

  read.mockResolvedValue(null);
  const startup = await loadStartup(() => {});

  expect(startup?.api.hasSession).toBe(false);
  expect(startup?.user).toBeNull();
  expect(me).not.toHaveBeenCalled();
});
