import { beforeEach, describe, expect, it } from "bun:test";
import { notificationsState, storageCalls, storageValues } from "../helpers/nativeModuleMocks";

const { registerForPushNotifications } = await import("@api/pushNotifications");
const { disconnectDeviceReminders, loadOwnedPushToken, saveRegisteredPushToken } = await import(
  "@hooks/usePushNotifications"
);

const DEVICE_TOKEN = "native-fcm-token-test";
const TABLET_TOKEN = "native-fcm-token-tablet";

function pushServer() {
  const owners = new Map<string, string>();
  const server = {
    error: null as Error | null,
    owners,
    signedInAs(userId: string) {
      return {
        deletePushSubscription: async (token: string) => {
          if (server.error) {
            throw server.error;
          }
          if (owners.get(token) === userId) {
            owners.delete(token);
          }
        },
        savePushSubscription: async (token: string) => {
          if (server.error) {
            throw server.error;
          }
          owners.set(token, userId);
        },
      };
    },
  };
  return server;
}

async function enableReminders(server: ReturnType<typeof pushServer>, userId: string) {
  const result = await registerForPushNotifications(userId);
  if (result.status !== "registered") {
    throw new Error("Expected the device to register");
  }
  await saveRegisteredPushToken(server.signedInAs(userId), result.token, null, "android");
}

describe("reminders on sign-out", () => {
  beforeEach(() => {
    storageCalls.length = 0;
    storageValues.clear();
    notificationsState.permissionStatus = "granted";
    notificationsState.unregisterCalls = 0;
    notificationsState.unregisterError = null;
  });

  it("removes only this device's registration", async () => {
    const server = pushServer();
    server.owners.set(TABLET_TOKEN, "ana");
    await enableReminders(server, "ana");

    await disconnectDeviceReminders(server.signedInAs("ana"), "ana");

    expect([...server.owners]).toEqual([[TABLET_TOKEN, "ana"]]);
    expect(storageValues.size).toBe(0);
  });

  it("does not turn reminders on for the next account", async () => {
    const server = pushServer();
    await enableReminders(server, "ana");
    await disconnectDeviceReminders(server.signedInAs("ana"), "ana");

    expect(await loadOwnedPushToken("marko")).toBeNull();
  });

  it("does nothing when reminders were never enabled", async () => {
    const server = pushServer();
    server.error = new Error("offline");

    await disconnectDeviceReminders(server.signedInAs("ana"), "ana");

    expect(notificationsState.unregisterCalls).toBe(0);
  });

  it("invalidates the device token when the server cannot remove it", async () => {
    const server = pushServer();
    await enableReminders(server, "ana");
    server.error = new Error("offline");

    await disconnectDeviceReminders(server.signedInAs("ana"), "ana");

    expect(notificationsState.unregisterCalls).toBe(1);
    expect(storageValues.size).toBe(0);
  });

  it("reports failure and keeps the token for a retry when nothing can be reached", async () => {
    const server = pushServer();
    await enableReminders(server, "ana");
    server.error = new Error("offline");
    notificationsState.unregisterError = new Error("SERVICE_NOT_AVAILABLE");

    await expect(disconnectDeviceReminders(server.signedInAs("ana"), "ana")).rejects.toThrow(
      "SERVICE_NOT_AVAILABLE",
    );
    expect(await loadOwnedPushToken("ana")).toBe(DEVICE_TOKEN);

    server.error = null;
    await disconnectDeviceReminders(server.signedInAs("ana"), "ana");
    expect(server.owners.size).toBe(0);
  });

  it("invalidates a token left by another account instead of reusing it", async () => {
    await enableReminders(pushServer(), "ana");

    expect(await loadOwnedPushToken("marko")).toBeNull();
    expect(notificationsState.unregisterCalls).toBe(1);
    expect(storageValues.size).toBe(0);
  });

  it("does not reuse a token stored without an owner after a fresh sign-in", async () => {
    storageValues.set("tend.pushToken", DEVICE_TOKEN);

    expect(await loadOwnedPushToken("marko")).toBeNull();
  });

  it("retries another account's token later when it cannot be invalidated", async () => {
    await enableReminders(pushServer(), "ana");
    notificationsState.unregisterError = new Error("SERVICE_NOT_AVAILABLE");

    expect(await loadOwnedPushToken("marko")).toBeNull();
    expect(storageValues.get("tend.pushToken")).toBe(DEVICE_TOKEN);

    await expect(
      disconnectDeviceReminders(pushServer().signedInAs("marko"), "marko"),
    ).rejects.toThrow("SERVICE_NOT_AVAILABLE");
  });

  it("keeps reminders on when the same account signs in after its session expired", async () => {
    await enableReminders(pushServer(), "ana");

    expect(await loadOwnedPushToken("ana")).toBe(DEVICE_TOKEN);
    expect(notificationsState.unregisterCalls).toBe(0);
  });
});
