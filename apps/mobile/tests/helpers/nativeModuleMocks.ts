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

type ReduceMotionListener = (enabled: boolean) => void;

export const motionState = {
  reduceMotion: false,
  listeners: new Set<ReduceMotionListener>(),
  runningLoops: 0,
  startedTransitions: 0,
};

export class AnimatedValueMock {
  constructor(public value: number) {}

  setValue(value: number) {
    this.value = value;
  }

  stopAnimation() {}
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
    addEventListener: (_event: string, listener: ReduceMotionListener) => {
      motionState.listeners.add(listener);
      return { remove: () => motionState.listeners.delete(listener) };
    },
    isReduceMotionEnabled: async () => motionState.reduceMotion,
  },
  Animated: {
    Value: AnimatedValueMock,
    View: "Animated.View",
    loop: () => ({
      start: () => {
        motionState.runningLoops += 1;
      },
      stop: () => {
        motionState.runningLoops -= 1;
      },
    }),
    parallel: () => ({
      start: () => {
        motionState.startedTransitions += 1;
      },
    }),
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
    getString: async () => null,
    remove: async (key: string) => {
      storageCalls.push({ action: "remove", key });
    },
    setString: async (key: string, value: string) => {
      storageCalls.push({ action: "set", key, value });
    },
  },
}));
