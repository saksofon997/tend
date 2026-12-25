import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { type ReactTestRenderer, act, create } from "react-test-renderer";
import type { AppScreenKey } from "../../src/utils/tabTransition";
import { motionState } from "../helpers/nativeModuleMocks";

const { AnimatedTabScreen } = await import("../../src/components/animated-tab-screen");
const { SkeletonBone } = await import("../../src/components/skeleton");

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let renderer: ReactTestRenderer | undefined;

beforeEach(() => {
  motionState.reduceMotion = false;
  motionState.runningLoops = 0;
  motionState.startedTransitions = 0;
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

describe("tab screen", () => {
  const screen = (activeTab: AppScreenKey) => (
    <AnimatedTabScreen activeTab={activeTab}>{(tab) => tab}</AnimatedTabScreen>
  );

  async function show(activeTab: AppScreenKey) {
    await act(async () => {
      if (renderer) {
        renderer.update(screen(activeTab));
      } else {
        renderer = create(screen(activeTab));
      }
    });
  }

  function expectAtRest() {
    const { opacity, transform } = animatedStyle();
    expect(opacity.value).toBe(1);
    expect(transform[0].translateX.value).toBe(0);
    expect(transform[1].translateY.value).toBe(0);
  }

  it("changes tabs immediately when Reduce Motion is on", async () => {
    motionState.reduceMotion = true;
    await show("home");
    await show("settings");

    expect(motionState.startedTransitions).toBe(0);
    expectAtRest();
  });

  it("follows the setting while mounted", async () => {
    await show("home");
    await show("settings");
    expect(motionState.startedTransitions).toBe(1);

    await changeReduceMotion(true);
    expectAtRest();
    await show("add");
    expect(motionState.startedTransitions).toBe(1);
    expectAtRest();

    await changeReduceMotion(false);
    expect(motionState.startedTransitions).toBe(1);
    await show("home");
    expect(motionState.startedTransitions).toBe(2);
  });
});
