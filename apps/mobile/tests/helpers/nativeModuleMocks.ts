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

type Listener = (update: { value: number }) => void;

class FakeAnimatedValue {
  private listeners: Listener[] = [];
  private onStop: (() => void) | null = null;

  constructor(public value: number) {}

  addListener(listener: Listener) {
    this.listeners.push(listener);
  }

  setValue(value: number) {
    this.stopAnimation();
    this.update(value);
  }

  stopAnimation() {
    const onStop = this.onStop;
    this.onStop = null;
    onStop?.();
  }

  update(value: number) {
    this.value = value;
    for (const listener of this.listeners) {
      listener({ value });
    }
  }

  animate(onStop: () => void) {
    this.stopAnimation();
    this.onStop = onStop;
  }

  settle() {
    this.onStop = null;
  }
}

const running = new Set<(ms: number) => void>();

/** Moves every running `Animated.timing` forward, linearly, then lets promises settle. */
export async function advanceAnimations(ms: number) {
  for (const step of [...running]) {
    step(ms);
  }
  await new Promise((resolve) => setTimeout(resolve, 0));
}

function timing(value: FakeAnimatedValue, config: { toValue: number; duration: number }) {
  return {
    start(onEnd?: (result: { finished: boolean }) => void) {
      const from = value.value;
      let elapsed = 0;
      const step = (ms: number) => {
        elapsed += ms;
        const progress = Math.min(1, elapsed / config.duration);
        value.update(from + (config.toValue - from) * progress);
        if (progress === 1) {
          running.delete(step);
          value.settle();
          onEnd?.({ finished: true });
        }
      };
      value.animate(() => {
        running.delete(step);
        onEnd?.({ finished: false });
      });
      running.add(step);
    },
  };
}

mock.module("react-native", () => ({
  Animated: {
    Value: FakeAnimatedValue,
    View: "Animated.View",
    loop: () => ({ start: () => undefined, stop: () => undefined }),
    sequence: (animations: unknown[]) => animations,
    timing,
  },
  Easing: { bezier: () => (progress: number) => progress },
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
