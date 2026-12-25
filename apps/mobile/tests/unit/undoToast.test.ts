import { afterEach, beforeEach, describe, expect, it, jest } from "bun:test";
import { UndoToast } from "@components/undo-toast";
import { createElement } from "react";
import { type ReactTestRenderer, act, create } from "react-test-renderer";
import { accessibilityState } from "../helpers/nativeModuleMocks";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let renderer: ReactTestRenderer;
let dismissed = 0;
let undone = 0;

async function show() {
  await act(async () => {
    renderer = create(
      createElement(UndoToast, {
        message: "Tended Water plants",
        onUndo: () => undone++,
        onDismiss: () => dismissed++,
      }),
    );
  });
}

const undoButton = () => renderer.root.findByProps({ accessibilityRole: "button" }).props;
const wait = (ms: number) => act(() => void jest.advanceTimersByTime(ms));
const setScreenReader = (enabled: boolean) =>
  act(() => {
    for (const listener of accessibilityState.screenReaderListeners) listener(enabled);
  });

beforeEach(() => {
  jest.useFakeTimers();
  dismissed = 0;
  undone = 0;
  accessibilityState.screenReader = false;
  accessibilityState.recommendedTimeout = null;
});

afterEach(() => {
  act(() => renderer.unmount());
  jest.useRealTimers();
});

describe("UndoToast", () => {
  it("dismisses after six seconds when nothing is holding it", async () => {
    await show();
    wait(5999);
    expect(dismissed).toBe(0);
    wait(1);
    expect(dismissed).toBe(1);
  });

  it("waits as long as Android's accessibility timeout asks", async () => {
    accessibilityState.recommendedTimeout = 30_000;
    await show();
    wait(29_999);
    expect(dismissed).toBe(0);
    wait(1);
    expect(dismissed).toBe(1);
  });

  it("keeps a focused Undo until focus leaves, and still undoes", async () => {
    await show();
    act(() => undoButton().onFocus());
    wait(60_000);
    expect(dismissed).toBe(0);
    act(() => undoButton().onPress());
    expect(undone).toBe(1);
    act(() => undoButton().onBlur());
    wait(6000);
    expect(dismissed).toBe(1);
  });

  it("stays up while a screen reader is on", async () => {
    accessibilityState.screenReader = true;
    await show();
    wait(60_000);
    expect(dismissed).toBe(0);
    setScreenReader(false);
    wait(6000);
    expect(dismissed).toBe(1);
  });
});
