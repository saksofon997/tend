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
    multiply: () => 0,
    loop: () => ({ start: () => undefined, stop: () => undefined }),
    sequence: (animations: unknown[]) => animations,
    timing: () => ({}),
  },
  AccessibilityInfo: { isReduceMotionEnabled: async () => false },
  ActivityIndicator: "ActivityIndicator",
  Easing: {},
  PanResponder: { create: () => ({ panHandlers: {} }) },
  AppState: { addEventListener: () => ({ remove: () => undefined }) },
  Platform: platformState,
  Pressable: "Pressable",
  StyleSheet: {
    create: <T>(styles: T) => styles,
  },
  Text: "Text",
  TextInput: "TextInput",
  View: "View",
  useWindowDimensions: () => ({ width: 360, height: 640 }),
}));

mock.module("react-native-svg", () => ({ default: "Svg", Path: "Path" }));

mock.module("lucide-react-native", () =>
  Object.fromEntries(
    [
      ..."Baby Car ChevronLeft CircleDot CookingPot Feather FileText Flower2 Hammer Heart".split(
        " ",
      ),
      ..."HeartPulse House MessageCircleHeart PawPrint Sprout TreePine Users Wallet".split(" "),
    ].map((name) => [name, name]),
  ),
);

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
