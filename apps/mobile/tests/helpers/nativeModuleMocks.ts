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

export const windowState = { width: 360, height: 640, fontScale: 1 };
export const focusEvents: Array<[unknown, string]> = [];

export const storageCalls: Array<{ key: string; value?: string; action: "set" | "remove" }> = [];

mock.module("expo-constants", () => ({
  default: constantsState,
}));

mock.module("expo-device", () => ({
  isDevice: deviceState.isDevice,
  default: deviceState,
}));

mock.module("react-native", () => ({
  AccessibilityInfo: {
    isReduceMotionEnabled: async () => false,
    sendAccessibilityEvent: (target: unknown, type: string) => focusEvents.push([target, type]),
  },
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
  ActivityIndicator: "ActivityIndicator",
  Easing: {},
  PanResponder: { create: () => ({ panHandlers: {} }) },
  AppState: { addEventListener: () => ({ remove: () => undefined }) },
  Keyboard: { addListener: () => ({ remove: () => undefined }), dismiss: () => undefined },
  Modal: "Modal",
  Platform: platformState,
  Pressable: "Pressable",
  ScrollView: "ScrollView",
  StyleSheet: {
    absoluteFillObject: {},
    create: <T>(styles: T) => styles,
  },
  Text: "Text",
  TextInput: "TextInput",
  View: "View",
  useWindowDimensions: () => windowState,
}));

mock.module("react-native-svg", () => ({ default: "Svg", Path: "Path" }));

mock.module("lucide-react-native", () =>
  Object.fromEntries(
    "Baby Car Check ChevronDown ChevronLeft CircleDot CookingPot EllipsisVertical Feather FileText Flower2 Hammer Heart HeartPulse House MessageCircleHeart PawPrint Pencil Sprout Trash2 TreePine Users Wallet X"
      .split(" ")
      .map((name) => [name, name]),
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

mock.module("react-native-safe-area-context", () => ({
  SafeAreaView: "SafeAreaView",
}));
