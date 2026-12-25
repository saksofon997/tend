import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { type ReactTestRenderer, act, create } from "react-test-renderer";
import { motionState } from "../helpers/nativeModuleMocks";

const { SkeletonBone } = await import("../../src/components/skeleton");

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let renderer: ReactTestRenderer | undefined;

beforeEach(() => {
  motionState.reduceMotion = false;
  motionState.runningLoops = 0;
});

afterEach(async () => {
  await act(async () => renderer?.unmount());
  renderer = undefined;
});

async function changeReduceMotion(enabled: boolean) {
  motionState.reduceMotion = enabled;
  await act(async () => {
    for (const listener of motionState.listeners) {
      listener(enabled);
    }
  });
}

function animatedStyle() {
  const [, style] = renderer?.root.findByType("Animated.View" as never).props.style ?? [];
  return style;
}

describe("loading skeleton", () => {
  async function renderBone() {
    await act(async () => {
      renderer = create(<SkeletonBone height={10} />);
    });
  }

  it("stays still when Reduce Motion is on", async () => {
    motionState.reduceMotion = true;
    await renderBone();

    expect(motionState.runningLoops).toBe(0);
    expect(animatedStyle().opacity.value).toBe(1);
  });

  it("stops and restarts as the setting changes", async () => {
    await renderBone();
    expect(motionState.runningLoops).toBe(1);

    await changeReduceMotion(true);
    expect(motionState.runningLoops).toBe(0);
    expect(animatedStyle().opacity.value).toBe(1);

    await changeReduceMotion(false);
    expect(motionState.runningLoops).toBe(1);
  });
});
