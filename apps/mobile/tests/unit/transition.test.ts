import { describe, expect, it } from "bun:test";
import { advanceAnimations } from "../helpers/nativeModuleMocks";

async function transitionFrom(start: number) {
  const { Animated } = await import("react-native");
  const { createTransition } = await import("../../src/utils/transition");
  const value = new Animated.Value(start);
  return createTransition(value, start, false);
}

describe("createTransition", () => {
  it("resolves true on arrival", async () => {
    const transition = await transitionFrom(0);
    const arrived = transition.to(1, 200);

    await advanceAnimations(100);
    expect(transition.current()).toBe(0.5);
    await advanceAnimations(100);

    expect(await arrived).toBe(true);
    expect(transition.current()).toBe(1);
  });

  it("turns around from where it is when a newer move takes over", async () => {
    const transition = await transitionFrom(0);
    const first = transition.to(100, 200);
    await advanceAnimations(100);
    const second = transition.to(0, 200);

    expect(await first).toBe(false);
    expect(transition.current()).toBe(50);
    await advanceAnimations(200);
    expect(await second).toBe(true);
    expect(transition.current()).toBe(0);
  });

  it("lands at once without a duration", async () => {
    const transition = await transitionFrom(0);

    const arrived = transition.to(1, 0);

    expect(transition.current()).toBe(1);
    expect(await arrived).toBe(true);
  });

  it("finishes a running move at its destination", async () => {
    const transition = await transitionFrom(0);
    const arrived = transition.to(1, 200);
    await advanceAnimations(50);

    transition.finish();

    expect(transition.current()).toBe(1);
    expect(await arrived).toBe(true);
  });

  it("finishing an idle transition leaves it alone", async () => {
    const transition = await transitionFrom(0.4);
    transition.finish();
    expect(transition.current()).toBe(0.4);
  });

  it("reports a stopped move as cut short", async () => {
    const transition = await transitionFrom(0);
    const arrived = transition.to(1, 200);

    transition.stop();

    expect(await arrived).toBe(false);
  });
});
