import { mock } from "bun:test";
import { createRequire } from "node:module";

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

export interface AlertButton {
  text?: string;
  onPress?: () => void;
}

export const alertCalls: Array<{ title: string; message?: string; buttons?: AlertButton[] }> = [];

mock.module("react-native", () => ({
  ActivityIndicator: "ActivityIndicator",
  Alert: {
    alert: (title: string, message?: string, buttons?: AlertButton[]) => {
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
  Image: "Image",
  Platform: platformState,
  Pressable: "Pressable",
  ScrollView: "ScrollView",
  StyleSheet: {
    create: <T>(styles: T) => styles,
  },
  Text: "Text",
  View: "View",
}));

mock.module("react-native-safe-area-context", () => ({ SafeAreaView: "SafeAreaView" }));

mock.module("react-native-svg", () => ({
  default: "Svg",
  Circle: "Circle",
  ClipPath: "ClipPath",
  Defs: "Defs",
  Ellipse: "Ellipse",
  G: "G",
  Line: "Line",
  LinearGradient: "LinearGradient",
  Path: "Path",
  Pattern: "Pattern",
  Polygon: "Polygon",
  Polyline: "Polyline",
  RadialGradient: "RadialGradient",
  Rect: "Rect",
  Stop: "Stop",
  Svg: "Svg",
}));

// Bun cannot load the icon package's ES module build, so tests use its CommonJS one.
const requireModule = createRequire(import.meta.url);
const lucideCommonJsPath = requireModule
  .resolve("lucide-react-native")
  .replace("/esm/", "/cjs/")
  .replace(/\.mjs$/, ".js");
mock.module("lucide-react-native", () => requireModule(lucideCommonJsPath));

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

mock.module(requireModule.resolve("../../assets/scene/tend-scene-portrait.webp"), () => ({
  default: 1,
}));
