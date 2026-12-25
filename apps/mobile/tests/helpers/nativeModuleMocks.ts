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

mock.module(require.resolve("../../assets/tend-logo.png"), () => ({ default: "tend-logo.png" }));

mock.module("lucide-react-native", () => ({
  ChevronRight: "ChevronRight",
  Clock3: "Clock3",
  MoveHorizontal: "MoveHorizontal",
  Repeat: "Repeat",
  SlidersHorizontal: "SlidersHorizontal",
}));

mock.module("@components/item-card", () => ({
  ItemCard: "ItemCard",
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
  Image: "Image",
  Platform: platformState,
  Pressable: "Pressable",
  StyleSheet: {
    create: <T>(styles: T) => styles,
  },
  Text: "Text",
  TouchableOpacity: "TouchableOpacity",
  View: "View",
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
