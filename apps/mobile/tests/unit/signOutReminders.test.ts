import { beforeEach, describe, expect, it } from "bun:test";
import { notificationsState, storageCalls, storageValues } from "../helpers/nativeModuleMocks";

const { ApiError } = await import("@api/apiError");
const { registerForPushNotifications } = await import("@api/pushNotifications");
const {
  claimStoredPushToken,
  disconnectDeviceReminders,
  saveRegisteredPushToken,
  syncStoredPushToken,
} = await import("@hooks/usePushNotifications");

const DEVICE_TOKEN = "native-fcm-token-test";
const TABLET_TOKEN = "native-fcm-token-tablet";

function pushServer() {
  const owners = new Map<string, string>();
  const server = {
    error: null as Error | null,
    owners,
    saveGate: Promise.resolve(),
    signedInAs(userId: string) {
      function failIfUnreachable() {
        if (server.error) {
          throw server.error;
        }
      }

      return {
        deletePushSubscription: async (token: string) => {
          failIfUnreachable();
          if (owners.get(token) === userId) {
            owners.delete(token);
          }
        },
        listPushSubscriptions: async () => {
          failIfUnreachable();
          return {
            subscriptions: [...owners]
              .filter(([, owner]) => owner === userId)
              .map(([token]) => ({ token })),
          };
        },
        savePushSubscription: async (token: string) => {
          await server.saveGate;
          failIfUnreachable();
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

function storeTokenFromOldVersion() {
  storageValues.set("tend.pushToken", DEVICE_TOKEN);
}

beforeEach(() => {
  storageCalls.length = 0;
  storageValues.clear();
  notificationsState.permissionStatus = "granted";
  notificationsState.unregisterCalls = 0;
  notificationsState.unregisterError = null;
});

describe("reminders on sign-out", () => {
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

    await syncStoredPushToken(server.signedInAs("marko"), "marko");

    expect(server.owners.size).toBe(0);
  });

  it("does nothing when reminders were never enabled", async () => {
    const server = pushServer();
    server.error = new ApiError("offline", 0);

    await disconnectDeviceReminders(server.signedInAs("ana"), "ana");

    expect(notificationsState.unregisterCalls).toBe(0);
  });

  it("does not register the device again when a save from an earlier Settings visit is slow", async () => {
    const server = pushServer();
    await enableReminders(server, "ana");
    const api = server.signedInAs("ana");
    let finishSave = () => {};
    server.saveGate = new Promise((resolve) => {
      finishSave = resolve;
    });

    const firstVisit = syncStoredPushToken(api, "ana");
    const secondVisit = syncStoredPushToken(api, "ana");
    const signOut = disconnectDeviceReminders(api, "ana");
    await new Promise((resolve) => setTimeout(resolve, 5));
    finishSave();
    await Promise.all([firstVisit, secondVisit, signOut]);

    expect(server.owners.size).toBe(0);
    expect(storageValues.size).toBe(0);
  });

  it("fails and stays retryable until the server confirms the removal", async () => {
    const server = pushServer();
    await enableReminders(server, "ana");
    server.error = new ApiError("offline", 0);

    await expect(disconnectDeviceReminders(server.signedInAs("ana"), "ana")).rejects.toThrow(
      "offline",
    );
    expect(server.owners.get(DEVICE_TOKEN)).toBe("ana");
    expect(storageValues.get("tend.pushToken")).toBe(DEVICE_TOKEN);
    expect(notificationsState.unregisterCalls).toBe(0);

    server.error = null;
    await disconnectDeviceReminders(server.signedInAs("ana"), "ana");
    expect(server.owners.size).toBe(0);
    expect(storageValues.size).toBe(0);
  });

  it("invalidates the device token when the session has already expired", async () => {
    const server = pushServer();
    await enableReminders(server, "ana");
    server.error = new ApiError("Unauthorized", 401);

    await disconnectDeviceReminders(server.signedInAs("ana"), "ana");

    // The row stays until the reminder job sees FCM reject the token.
    expect(server.owners.get(DEVICE_TOKEN)).toBe("ana");
    expect(notificationsState.unregisterCalls).toBe(1);
    expect(storageValues.size).toBe(0);
  });

  it("stays retryable when the session expired and the token cannot be invalidated", async () => {
    const server = pushServer();
    await enableReminders(server, "ana");
    server.error = new ApiError("Unauthorized", 401);
    notificationsState.unregisterError = new Error("SERVICE_NOT_AVAILABLE");

    await expect(disconnectDeviceReminders(server.signedInAs("ana"), "ana")).rejects.toThrow(
      "SERVICE_NOT_AVAILABLE",
    );
    expect(storageValues.get("tend.pushToken")).toBe(DEVICE_TOKEN);
  });

  it("removes and invalidates an old-version token whose owner was never settled", async () => {
    const server = pushServer();
    server.owners.set(DEVICE_TOKEN, "ana");
    storeTokenFromOldVersion();

    await disconnectDeviceReminders(server.signedInAs("ana"), "ana");

    expect(server.owners.size).toBe(0);
    expect(notificationsState.unregisterCalls).toBe(1);
  });
});

describe("a stored token at sign-in", () => {
  it("invalidates a token left by another account instead of reusing it", async () => {
    const server = pushServer();
    await enableReminders(server, "ana");

    await syncStoredPushToken(server.signedInAs("marko"), "marko");

    expect(server.owners.get(DEVICE_TOKEN)).not.toBe("marko");
    expect(notificationsState.unregisterCalls).toBe(1);
    expect(storageValues.size).toBe(0);
  });

  it("retries another account's token later when it cannot be invalidated", async () => {
    const server = pushServer();
    await enableReminders(server, "ana");
    notificationsState.unregisterError = new Error("SERVICE_NOT_AVAILABLE");
    const api = server.signedInAs("marko");

    expect(await claimStoredPushToken(api, "marko")).toBeNull();
    expect(storageValues.get("tend.pushToken")).toBe(DEVICE_TOKEN);

    notificationsState.unregisterError = null;
    expect(await claimStoredPushToken(api, "marko")).toBeNull();
    expect(storageValues.size).toBe(0);
  });

  it("keeps reminders on when the same account signs in after its session expired", async () => {
    const server = pushServer();
    await enableReminders(server, "ana");

    expect(await claimStoredPushToken(server.signedInAs("ana"), "ana")).toBe(DEVICE_TOKEN);
    expect(notificationsState.unregisterCalls).toBe(0);
  });

  it("does not opt in the current account after an upgrade when the token was another's", async () => {
    const server = pushServer();
    server.owners.set(DEVICE_TOKEN, "ana");
    storeTokenFromOldVersion();

    await syncStoredPushToken(server.signedInAs("marko"), "marko");

    expect(server.owners.get(DEVICE_TOKEN)).toBe("ana");
    expect(notificationsState.unregisterCalls).toBe(1);
    expect(storageValues.size).toBe(0);
  });

  it("keeps reminders on after an upgrade when the server confirms the owner", async () => {
    const server = pushServer();
    server.owners.set(DEVICE_TOKEN, "ana");
    storeTokenFromOldVersion();

    expect(await claimStoredPushToken(server.signedInAs("ana"), "ana")).toBe(DEVICE_TOKEN);
    expect(storageValues.get("tend.pushTokenOwner")).toBe("ana");
  });

  it("neither reuses nor discards an old-version token while the server is unreachable", async () => {
    const server = pushServer();
    server.error = new ApiError("offline", 0);
    storeTokenFromOldVersion();

    expect(await claimStoredPushToken(server.signedInAs("marko"), "marko")).toBeNull();
    expect(storageValues.get("tend.pushToken")).toBe(DEVICE_TOKEN);
    expect(storageValues.has("tend.pushTokenOwner")).toBe(false);
    expect(notificationsState.unregisterCalls).toBe(0);
  });
});
