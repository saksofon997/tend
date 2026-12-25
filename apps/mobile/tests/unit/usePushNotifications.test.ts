import { afterEach, describe, expect, it } from "bun:test";
import {
  deleteRegisteredPushToken,
  isLegacyExpoPushToken,
  isNativePushToken,
  saveRegisteredPushToken,
  syncStoredPushToken,
} from "@hooks/usePushNotifications";
import { type Locale, setLocale } from "@i18n";
import { storedValues } from "../helpers/nativeModuleMocks";

function pushApi() {
  const calls: Array<{ method: "delete" | "save"; token: string; platform?: "ios" | "android" }> =
    [];

  return {
    calls,
    api: {
      deletePushSubscription: async (token: string) => {
        calls.push({ method: "delete", token });
      },
      savePushSubscription: async (token: string, platform: "ios" | "android") => {
        calls.push({ method: "save", platform, token });
      },
    },
  };
}

describe("push notification subscription sync", () => {
  it("recognizes native tokens and legacy Expo tokens", () => {
    expect(isLegacyExpoPushToken("ExpoPushToken[abc-123]")).toBe(true);
    expect(isLegacyExpoPushToken("ExponentPushToken[abc-123]")).toBe(true);
    expect(isNativePushToken("native-device-token")).toBe(true);
    expect(isNativePushToken("ExpoPushToken[abc-123]")).toBe(false);
  });

  it("saves the enabled device token to the API", async () => {
    const { api, calls } = pushApi();

    await saveRegisteredPushToken(api, "native-fcm-token-new", null, "ios");

    expect(calls).toEqual([{ method: "save", platform: "ios", token: "native-fcm-token-new" }]);
  });

  it("removes a previous server token when enabling refreshes the token", async () => {
    const { api, calls } = pushApi();

    await saveRegisteredPushToken(api, "native-fcm-token-new", "native-fcm-token-old", "android");

    expect(calls).toEqual([
      { method: "delete", token: "native-fcm-token-old" },
      { method: "save", platform: "android", token: "native-fcm-token-new" },
    ]);
  });

  it("uses the stored token fallback when disabling before state is populated", async () => {
    const { api, calls } = pushApi();

    await deleteRegisteredPushToken(api, null, "native-fcm-token-stored");

    expect(calls).toEqual([{ method: "delete", token: "native-fcm-token-stored" }]);
  });

  it("deletes legacy Expo tokens from the server when disabling", async () => {
    const { api, calls } = pushApi();

    await deleteRegisteredPushToken(api, null, "ExpoPushToken[stored-token]");

    expect(calls).toEqual([{ method: "delete", token: "ExpoPushToken[stored-token]" }]);
  });
});

describe("notification language sync", () => {
  afterEach(() => {
    storedValues.clear();
    setLocale("en");
  });

  it("sends the chosen language when reminders are turned on", async () => {
    const locales: Locale[] = [];
    setLocale("sr");

    await saveRegisteredPushToken(
      {
        deletePushSubscription: async () => undefined,
        savePushSubscription: async (_token, _platform, locale) => {
          locales.push(locale);
        },
      },
      "native-fcm-token-new",
      null,
      "android",
    );

    expect(locales).toEqual(["sr"]);
  });

  it("does nothing while reminders are off", async () => {
    const { api, calls } = pushApi();

    await syncStoredPushToken(api, "ana");

    expect(calls).toEqual([]);
  });

  it("finishes on the latest language when an earlier save is slow", async () => {
    storedValues.set("tend.pushToken", "native-fcm-token-stored");
    storedValues.set("tend.pushTokenOwner", "ana");
    const started: Locale[] = [];
    let savedLocale: Locale | null = null;
    let finishFirstSave: () => void = () => undefined;
    const firstSave = new Promise<void>((resolve) => {
      finishFirstSave = resolve;
    });
    const api = {
      savePushSubscription: async (_token: string, _platform: string, locale: Locale) => {
        started.push(locale);
        if (started.length === 1) {
          await firstSave;
        }
        savedLocale = locale;
      },
    };

    setLocale("sr");
    const first = syncStoredPushToken(api, "ana");
    await Bun.sleep(0);
    setLocale("en");
    const second = syncStoredPushToken(api, "ana");
    await Bun.sleep(0);
    expect(started).toEqual(["sr"]);

    finishFirstSave();
    await Promise.all([first, second]);

    expect(started).toEqual(["sr", "en"]);
    expect(savedLocale as Locale | null).toBe("en");
  });

  it("keeps syncing after a save fails", async () => {
    storedValues.set("tend.pushToken", "native-fcm-token-stored");
    storedValues.set("tend.pushTokenOwner", "ana");
    const { api, calls } = pushApi();

    await syncStoredPushToken(
      {
        ...api,
        savePushSubscription: async () => {
          throw new Error("offline");
        },
      },
      "ana",
    );
    await syncStoredPushToken(api, "ana");

    expect(calls).toHaveLength(1);
  });
});
