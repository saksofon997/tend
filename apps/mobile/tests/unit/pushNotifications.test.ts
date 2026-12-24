import { beforeEach, describe, expect, it } from "bun:test";
import { notificationsState, storageCalls, storageValues } from "../helpers/nativeModuleMocks";

const {
  adoptUnownedPushToken,
  clearScheduledPushNotifications,
  disablePushNotifications,
  registerForPushNotifications,
} = await import("@api/pushNotifications");

describe("push notifications", () => {
  beforeEach(() => {
    storageCalls.length = 0;
    storageValues.clear();
    notificationsState.permissionStatus = "granted";
    notificationsState.cancelScheduledCalls = 0;
  });

  it("registers a native device push token for server-side FCM sends", async () => {
    const result = await registerForPushNotifications("ana");

    expect(result).toEqual({
      status: "registered",
      token: "native-fcm-token-test",
    });
    expect(storageCalls).toEqual([
      { action: "set", key: "tend.pushToken", value: "native-fcm-token-test" },
      { action: "set", key: "tend.pushTokenOwner", value: "ana" },
    ]);
  });

  it("does not store a token when permission is denied", async () => {
    notificationsState.permissionStatus = "denied";

    const result = await registerForPushNotifications("ana");

    expect(result.status).toBe("denied");
    expect(storageCalls).toEqual([]);
  });

  it("clears any local schedules left from older app versions", async () => {
    await clearScheduledPushNotifications();

    expect(notificationsState.cancelScheduledCalls).toBe(1);
  });

  it("removes local token state when notifications are disabled", async () => {
    await disablePushNotifications();

    expect(storageCalls).toEqual([
      { action: "remove", key: "tend.pushToken" },
      { action: "remove", key: "tend.pushTokenOwner" },
    ]);
    expect(notificationsState.cancelScheduledCalls).toBe(1);
  });

  it("keeps reminders on for a restored session whose token predates owners", async () => {
    storageValues.set("tend.pushToken", "native-fcm-token-test");

    await adoptUnownedPushToken("ana");

    expect(storageValues.get("tend.pushTokenOwner")).toBe("ana");
  });

  it("does not take over a token that already has an owner", async () => {
    storageValues.set("tend.pushToken", "native-fcm-token-test");
    storageValues.set("tend.pushTokenOwner", "ana");

    await adoptUnownedPushToken("marko");

    expect(storageValues.get("tend.pushTokenOwner")).toBe("ana");
  });

  it("records no owner when no token is stored", async () => {
    await adoptUnownedPushToken("ana");

    expect(storageCalls).toEqual([]);
  });
});
