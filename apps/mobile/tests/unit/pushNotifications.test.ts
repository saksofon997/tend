import { beforeEach, describe, expect, it } from "bun:test";
import { notificationsState, storageCalls } from "../helpers/nativeModuleMocks";

import {
  clearScheduledPushNotifications,
  disablePushNotifications,
  registerForPushNotifications,
} from "@api/pushNotifications";

describe("push notifications", () => {
  beforeEach(() => {
    storageCalls.length = 0;
    notificationsState.permissionStatus = "granted";
    notificationsState.cancelScheduledCalls = 0;
  });

  it("registers a native device push token for server-side FCM sends", async () => {
    const result = await registerForPushNotifications();

    expect(result).toEqual({
      status: "registered",
      token: "native-fcm-token-test",
    });
    expect(storageCalls).toEqual([
      { action: "set", key: "tend.pushToken", value: "native-fcm-token-test" },
    ]);
  });

  it("does not store a token when permission is denied", async () => {
    notificationsState.permissionStatus = "denied";

    const result = await registerForPushNotifications();

    expect(result.status).toBe("denied");
    expect(storageCalls).toEqual([]);
  });

  it("clears any local schedules left from older app versions", async () => {
    await clearScheduledPushNotifications();

    expect(notificationsState.cancelScheduledCalls).toBe(1);
  });

  it("removes local token state when notifications are disabled", async () => {
    await disablePushNotifications();

    expect(storageCalls).toEqual([{ action: "remove", key: "tend.pushToken" }]);
    expect(notificationsState.cancelScheduledCalls).toBe(1);
  });
});
