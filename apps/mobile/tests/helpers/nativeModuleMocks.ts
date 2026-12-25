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

export const windowDimensions = { fontScale: 1, height: 800, scale: 2, width: 411 };

export const hardwareBackHandlers = new Set<() => boolean>();

export const storageCalls: Array<{ key: string; value?: string; action: "set" | "remove" }> = [];

mock.module("expo-constants", () => ({
  default: constantsState,
}));

mock.module("expo-device", () => ({
  isDevice: deviceState.isDevice,
  default: deviceState,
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
  BackHandler: {
    addEventListener: (_event: string, handler: () => boolean) => {
      hardwareBackHandlers.add(handler);
      return { remove: () => hardwareBackHandlers.delete(handler) };
    },
  },
  Modal: "Modal",
  Platform: platformState,
  Pressable: "Pressable",
  ScrollView: "ScrollView",
  StyleSheet: {
    create: <T>(styles: T) => styles,
  },
  Text: "Text",
  TouchableOpacity: "TouchableOpacity",
  View: "View",
  useWindowDimensions: () => windowDimensions,
}));

mock.module("lucide-react-native", () => ({
  Check: "Check",
  ChevronDown: "ChevronDown",
  ChevronLeft: "ChevronLeft",
  Plus: "Plus",
  Trash2: "Trash2",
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
