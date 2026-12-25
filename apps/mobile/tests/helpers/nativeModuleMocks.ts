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

export const motionState = {
  reduced: false,
  listeners: new Set<(enabled: boolean) => void>(),
  started: [] as Array<{ toValue: number; finish: () => void; stopped: boolean }>,
};

export const keyboardState = { visible: false, dismissed: 0 };

export const announcements: string[] = [];

mock.module("expo-constants", () => ({
  default: constantsState,
}));

mock.module("expo-device", () => ({
  isDevice: deviceState.isDevice,
  default: deviceState,
}));

mock.module("react-native", () => ({
  AccessibilityInfo: {
    isReduceMotionEnabled: async () => motionState.reduced,
    addEventListener: (_: string, listener: (enabled: boolean) => void) => {
      motionState.listeners.add(listener);
      return { remove: () => motionState.listeners.delete(listener) };
    },
    announceForAccessibility: (message: string) => announcements.push(message),
  },
  Easing: { bezier: () => undefined },
  Keyboard: {
    isVisible: () => keyboardState.visible,
    dismiss: () => {
      keyboardState.dismissed += 1;
    },
  },
  Animated: {
    Value: class {
      constructor(public value: number) {}
      setValue(value: number) {
        this.value = value;
      }
      interpolate(config: unknown) {
        return config;
      }
    },
    View: "Animated.View",
    loop: () => ({ start: () => undefined, stop: () => undefined }),
    sequence: (animations: unknown[]) => animations,
    timing: (value: { value: number }, config: { toValue: number }) => {
      const animation = {
        toValue: config.toValue,
        stopped: false,
        done: (_: { finished: boolean }) => {},
        start(done?: (result: { finished: boolean }) => void) {
          if (done) animation.done = done;
          motionState.started.push(animation);
        },
        stop() {
          animation.stopped = true;
        },
        finish() {
          value.value = config.toValue;
          animation.done({ finished: true });
        },
      };
      return animation;
    },
  },
  Platform: platformState,
  Pressable: "Pressable",
  TouchableOpacity: "TouchableOpacity",
  StyleSheet: {
    create: <T>(styles: T) => styles,
  },
  Text: "Text",
  TextInput: "TextInput",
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
