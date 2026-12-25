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

export const focusEvents: Array<[unknown, string]> = [];

export const storageCalls: Array<{ key: string; value?: string; action: "set" | "remove" }> = [];

export const motionState = { reduced: false };

export const motionListeners = new Set<(reduced: boolean) => void>();

export interface MockAnimation {
  toValue: number;
  duration?: number;
  stopped: boolean;
  end?: (result: { finished: boolean }) => void;
}

export const animations: MockAnimation[] = [];

export function finishAnimations() {
  for (const animation of animations.splice(0)) {
    if (!animation.stopped) {
      animation.end?.({ finished: true });
    }
  }
}

mock.module("expo-constants", () => ({
  default: constantsState,
}));

mock.module("expo-device", () => ({
  isDevice: deviceState.isDevice,
  default: deviceState,
}));

mock.module("react-native", () => ({
  AccessibilityInfo: {
    sendAccessibilityEvent: (target: unknown, type: string) => focusEvents.push([target, type]),
    isReduceMotionEnabled: async () => motionState.reduced,
    addEventListener: (_event: string, listener: (reduced: boolean) => void) => {
      motionListeners.add(listener);
      return { remove: () => motionListeners.delete(listener) };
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
    timing: (_value: unknown, config: { toValue: number; duration?: number }) => {
      const animation: MockAnimation = {
        toValue: config.toValue,
        duration: config.duration,
        stopped: false,
      };
      return {
        start: (end?: MockAnimation["end"]) => {
          animation.end = end;
          animations.push(animation);
        },
        stop: () => {
          animation.stopped = true;
        },
      };
    },
  },
  Easing: { bezier: () => (value: number) => value },
  Keyboard: { dismiss: () => undefined },
  Modal: "Modal",
  Platform: platformState,
  Pressable: "Pressable",
  ScrollView: "ScrollView",
  StyleSheet: {
    absoluteFill: {},
    absoluteFillObject: {},
    create: <T>(styles: T) => styles,
  },
  Text: "Text",
  View: "View",
  useWindowDimensions: () => ({ width: 320, height: 640 }),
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
