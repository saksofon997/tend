import { afterEach, describe, expect, it, jest, mock } from "bun:test";
import { createElement } from "react";
import {
  animations,
  finishAnimations,
  focusEvents,
  motionListeners,
  motionState,
} from "../helpers/nativeModuleMocks";

mock.module("lucide-react-native", () => ({ Check: "Check", ChevronDown: "ChevronDown" }));

const { act, create } = await import("react-test-renderer");
const { TransitionModal, SHEET_MOTION_MS, POPOVER_MOTION_MS } = await import(
  "../../src/components/transition-modal"
);
const { TimeSelect } = await import("../../src/components/time-select");
const { FOCUS_RETURN_DELAY_MS } = await import("../../src/hooks/useFocusReturn");

type Renderer = ReturnType<typeof create>;
type Props = Partial<Parameters<typeof TransitionModal>[0]>;

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const content = createElement("Content");
const sheet = (props: Props) =>
  createElement(
    TransitionModal as (props: Props) => ReturnType<typeof TransitionModal>,
    { visible: false, onRequestClose: () => undefined, ...props },
    content,
  );

async function render(element: ReturnType<typeof createElement>) {
  let renderer!: Renderer;
  await act(async () => {
    renderer = create(element, { createNodeMock: () => ({ measureInWindow }) });
  });
  return renderer;
}

function measureInWindow(callback: (x: number, y: number, w: number, h: number) => void) {
  callback(16, 100, 140, 48);
}

const update = (renderer: Renderer, props: Props) => act(() => renderer.update(sheet(props)));
const host = (renderer: Renderer, type: string) =>
  renderer.root.findAll((node) => String(node.type) === type);
const isShown = (renderer: Renderer) => host(renderer, "Modal")[0].props.visible;
const blocksTaps = (renderer: Renderer) =>
  host(renderer, "View").some((node) => node.props.onStartShouldSetResponder);
const surfaceStyle = (renderer: Renderer) =>
  Object.assign({}, ...[host(renderer, "Animated.View").at(-1)?.props.style].flat(2));
const setReducedMotion = (reduced: boolean) =>
  act(() => {
    for (const listener of motionListeners) {
      listener(reduced);
    }
  });

afterEach(() => {
  animations.length = 0;
  focusEvents.length = 0;
  motionState.reduced = false;
  jest.useRealTimers();
});

describe("TransitionModal", () => {
  it("rises in and stays up until the reverse transition ends", async () => {
    let hidden = 0;
    const onHidden = () => hidden++;
    const renderer = await render(sheet({ onHidden }));
    expect(isShown(renderer)).toBe(false);

    update(renderer, { visible: true, onHidden });
    expect(animations.at(-1)).toMatchObject({ toValue: 1, duration: SHEET_MOTION_MS });
    expect(surfaceStyle(renderer).transform).toBeDefined();
    expect(blocksTaps(renderer)).toBe(false);
    finishAnimations();

    update(renderer, { visible: false, onHidden });
    expect(animations.at(-1)).toMatchObject({ toValue: 0, duration: SHEET_MOTION_MS });
    expect(isShown(renderer)).toBe(true);
    expect(blocksTaps(renderer)).toBe(true);

    act(() => finishAnimations());
    expect(isShown(renderer)).toBe(false);
    expect(host(renderer, "Content")).toHaveLength(0);
    expect(hidden).toBe(1);
  });

  it("reverses an interrupted close without hiding", async () => {
    const renderer = await render(sheet({ visible: true }));
    update(renderer, { visible: false });
    const closing = animations.at(-1);
    update(renderer, { visible: true });

    expect(closing?.stopped).toBe(true);
    act(() => finishAnimations());
    expect(isShown(renderer)).toBe(true);
    expect(blocksTaps(renderer)).toBe(false);
  });

  it("shows the final state at once with reduced motion", async () => {
    motionState.reduced = true;
    const renderer = await render(sheet({}));

    update(renderer, { visible: true });
    expect(isShown(renderer)).toBe(true);
    update(renderer, { visible: false });
    expect(isShown(renderer)).toBe(false);
    expect(animations).toHaveLength(0);
  });

  it("finishes a running close when reduced motion turns on", async () => {
    const renderer = await render(sheet({ visible: true }));
    update(renderer, { visible: false });
    setReducedMotion(true);

    expect(isShown(renderer)).toBe(false);
  });

  it("only fades a popover", async () => {
    const renderer = await render(sheet({ visible: true, variant: "popover" }));

    expect(animations.at(-1)?.duration).toBe(POPOVER_MOTION_MS);
    expect(surfaceStyle(renderer).transform).toBeUndefined();
  });
});

describe("TimeSelect", () => {
  it("returns focus to its trigger after Android Back", async () => {
    const renderer = await render(
      createElement(TimeSelect, {
        value: "09:00",
        onChange: () => undefined,
        accessibilityLabel: "Start",
      }),
    );
    jest.useFakeTimers();
    const trigger = () => host(renderer, "Pressable")[0];
    act(() => trigger().props.onPress());
    expect(isShown(renderer)).toBe(true);

    act(() => host(renderer, "Modal")[0].props.onRequestClose());
    act(() => finishAnimations());
    act(() => {
      jest.advanceTimersByTime(FOCUS_RETURN_DELAY_MS);
    });

    expect(isShown(renderer)).toBe(false);
    expect(focusEvents.map(([, type]) => type)).toEqual(["viewHoverEnter"]);
  });
});
