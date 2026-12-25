import { mock } from "bun:test";

/** Shared mutable mocks so modules cached by earlier test files stay controllable. */
export const platformState = {
  OS: "android" as string,
};

export const constantsState = {
  appOwnership: "standalone" as string | null,
};

export const deviceState = {
  isDevice: true,
};

export const notificationsState = {
  cancelScheduledCalls: 0,
  permissionStatus: "granted",
  unregisterCalls: 0,
  unregisterError: null as Error | null,
};

export const storageState = { removeError: null as Error | null };

export const storageValues = new Map<string, string>();

export const storageCalls: Array<{ key: string; value?: string; action: "set" | "remove" }> = [];

mock.module("expo-constants", () => ({
  default: constantsState,
}));

mock.module("expo-device", () => ({
  isDevice: deviceState.isDevice,
  default: deviceState,
}));

mock.module("expo-notifications", () => ({
  AndroidImportance: { DEFAULT: 3 },
  cancelAllScheduledNotificationsAsync: async () => {
    notificationsState.cancelScheduledCalls += 1;
  },
  getDevicePushTokenAsync: async () => ({ data: "native-fcm-token-test" }),
  getPermissionsAsync: async () => ({ status: notificationsState.permissionStatus }),
  requestPermissionsAsync: async () => ({ status: notificationsState.permissionStatus }),
  setNotificationChannelAsync: async () => undefined,
  setNotificationHandler: () => undefined,
  unregisterForNotificationsAsync: async () => {
    notificationsState.unregisterCalls += 1;
    if (notificationsState.unregisterError) {
      throw notificationsState.unregisterError;
    }
  },
}));

mock.module("react-native", () => ({
  Animated: {
    Value: class {
      constructor(readonly value: number) {}
    },
    View: "Animated.View",
    loop: () => ({ start: () => undefined, stop: () => undefined }),
    sequence: (animations: unknown[]) => animations,
    timing: () => ({}),
  },
  Platform: platformState,
  StyleSheet: {
    create: <T>(styles: T) => styles,
  },
  View: "View",
}));

mock.module("@utils/storage", () => ({
  storage: {
    getString: async (key: string) => storageValues.get(key) ?? null,
    remove: async (key: string) => {
      if (storageState.removeError) {
        throw storageState.removeError;
      }
      storageValues.delete(key);
      storageCalls.push({ action: "remove", key });
    },
    setString: async (key: string, value: string) => {
      storageValues.set(key, value);
      storageCalls.push({ action: "set", key, value });
    },
  },
}));
