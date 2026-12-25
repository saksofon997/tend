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

export const hardwareBackHandlers = new Set<() => boolean>();

export const accessibilityFocusCalls: unknown[] = [];

export type AlertButton = { text: string; style?: string; onPress?: () => void };

export const alertCalls: Array<{ title: string; message: string; buttons: AlertButton[] }> = [];

export const notificationsState = {
  permissionStatus: "granted",
  cancelScheduledCalls: 0,
};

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
}));

mock.module("react-native", () => ({
  AccessibilityInfo: {
    sendAccessibilityEvent: (target: unknown, event: string) => {
      if (event === "focus") {
        accessibilityFocusCalls.push(target);
      }
    },
  },
  Alert: {
    alert: (title: string, message: string, buttons: AlertButton[]) => {
      alertCalls.push({ title, message, buttons });
    },
  },
  Animated: {
    Value: class {
      constructor(readonly value: number) {}
    },
    View: "Animated.View",
    loop: () => ({ start: () => undefined, stop: () => undefined }),
    sequence: (animations: unknown[]) => animations,
    timing: () => ({}),
  },
  BackHandler: {
    addEventListener: (_event: string, handler: () => boolean) => {
      hardwareBackHandlers.add(handler);
      return { remove: () => hardwareBackHandlers.delete(handler) };
    },
  },
  KeyboardAvoidingView: "KeyboardAvoidingView",
  Platform: platformState,
  Pressable: "Pressable",
  RefreshControl: "RefreshControl",
  ScrollView: "ScrollView",
  StyleSheet: {
    create: <T>(styles: T) => styles,
  },
  Text: "Text",
  TextInput: "TextInput",
  TouchableOpacity: "TouchableOpacity",
  View: "View",
}));

mock.module("lucide-react-native", () => ({
  Bell: "Bell",
  CalendarClock: "CalendarClock",
  Check: "Check",
  ChevronDown: "ChevronDown",
  ChevronLeft: "ChevronLeft",
  ChevronRight: "ChevronRight",
  Globe: "Globe",
  Languages: "Languages",
  LogOut: "LogOut",
}));

mock.module("@utils/storage", () => ({
  storage: {
    getString: async () => null,
    remove: async (key: string) => {
      storageCalls.push({ action: "remove", key });
    },
    setString: async (key: string, value: string) => {
      storageCalls.push({ action: "set", key, value });
    },
  },
}));
