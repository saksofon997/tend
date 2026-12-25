import { Animated, Easing } from "react-native";

const tendEase = Easing.bezier(0.25, 0.1, 0.25, 1);

export interface Transition {
  /** Resolves to whether it arrived; a newer move, `set` or `stop` cuts it short. */
  to: (toValue: number, duration: number) => Promise<boolean>;
  set: (value: number) => void;
  current: () => number;
  /** Jumps to where the running move was heading. */
  finish: () => void;
  stop: () => void;
}

export function createTransition(
  value: Animated.Value,
  startsAt: number,
  useNativeDriver: boolean,
): Transition {
  let position = startsAt;
  let running: { toValue: number; resolve: (arrived: boolean) => void } | null = null;
  // The JS side of a natively driven value is only up to date while something listens.
  value.addListener((update) => {
    position = update.value;
  });

  function set(next: number) {
    running = null;
    position = next;
    value.setValue(next);
  }

  return {
    current: () => position,
    set,
    finish() {
      const move = running;
      if (move) {
        move.resolve(true);
        set(move.toValue);
      }
    },
    stop() {
      running = null;
      value.stopAnimation();
    },
    to(toValue, duration) {
      if (duration === 0) {
        set(toValue);
        return Promise.resolve(true);
      }
      return new Promise((resolve) => {
        const move = { resolve, toValue };
        Animated.timing(value, { duration, easing: tendEase, toValue, useNativeDriver }).start(
          ({ finished }) => {
            if (running === move) {
              running = null;
            }
            resolve(finished);
          },
        );
        running = move;
      });
    },
  };
}
