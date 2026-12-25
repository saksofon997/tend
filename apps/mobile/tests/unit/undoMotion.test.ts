import { describe, expect, it } from "bun:test";
import { advanceAnimations } from "../helpers/nativeModuleMocks";

async function setUp(reducedMotion = false) {
  const { Animated } = await import("react-native");
  const { createTransition } = await import("../../src/utils/transition");
  const { createUndoMotion } = await import("../../src/utils/undoMotion");
  const shown = createTransition(new Animated.Value(0), 0, true);
  const timers = new Set<{ action: () => void; ms: number }>();
  const calls = { dismissed: 0, undone: 0 };
  const motion = createUndoMotion({
    shown,
    reducedMotion: () => reducedMotion,
    onDismiss: () => {
      calls.dismissed += 1;
    },
    schedule: (action, ms) => {
      const timer = { action, ms };
      timers.add(timer);
      return () => timers.delete(timer);
    },
  });
  const undo = () =>
    motion.undo(() => {
      calls.undone += 1;
    });
  return { calls, motion, shown, timers, undo };
}

describe("Undo message", () => {
  it("stays 6 seconds after easing in, then eases out", async () => {
    const { calls, motion, shown, timers } = await setUp();
    motion.show();
    await advanceAnimations(240);
    expect(shown.current()).toBe(1);

    const [timer] = timers;
    expect(timer.ms).toBe(6240);
    timer.action();
    expect(calls.dismissed).toBe(0);
    await advanceAnimations(180);

    expect(shown.current()).toBe(0);
    expect(calls.dismissed).toBe(1);
  });

  it("restarts its time for a newer tend without hiding", async () => {
    const { motion, shown, timers } = await setUp();
    motion.show();
    await advanceAnimations(240);
    const [first] = timers;

    motion.show();

    expect(shown.current()).toBe(1);
    expect(timers.size).toBe(1);
    expect(timers.has(first)).toBe(false);
  });

  it("comes back when a newer tend lands while it leaves", async () => {
    const { calls, motion, shown, timers } = await setUp();
    motion.show();
    await advanceAnimations(240);
    [...timers][0].action();
    await advanceAnimations(90);

    motion.show();
    await advanceAnimations(240);

    expect(shown.current()).toBe(1);
    expect(calls.dismissed).toBe(0);
  });

  it("undoes once and eases out", async () => {
    const { calls, motion, timers, undo } = await setUp();
    motion.show();
    await advanceAnimations(240);

    undo();
    undo();
    expect(calls).toEqual({ dismissed: 0, undone: 1 });
    expect(timers.size).toBe(0);
    await advanceAnimations(180);

    expect(calls.dismissed).toBe(1);
  });

  it("can undo again after a failed Undo brings it back", async () => {
    const { calls, motion, undo } = await setUp();
    motion.show();
    undo();
    motion.show();
    undo();
    expect(calls.undone).toBe(2);
  });

  it("appears and leaves at once with reduced motion", async () => {
    const { calls, motion, shown, undo } = await setUp(true);
    motion.show();
    expect(shown.current()).toBe(1);
    undo();
    expect(shown.current()).toBe(0);
    await advanceAnimations(0);
    expect(calls.dismissed).toBe(1);
  });
});
