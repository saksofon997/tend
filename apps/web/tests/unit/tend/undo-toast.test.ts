import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, jest } from "bun:test";
import { UndoToast } from "@/components/tend/undo-toast";
import { I18nProvider } from "@/lib/i18n/client";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act, createElement } from "react";
import type { Root } from "react-dom/client";

let root: Root;
let createRoot: typeof import("react-dom/client").createRoot;
let dismissed = 0;
let undone = 0;

const button = () => document.querySelector("button") as HTMLButtonElement;
const toast = () => document.querySelector("output") as HTMLOutputElement;
const wait = (ms: number) => act(() => void jest.advanceTimersByTime(ms));
const pointer = (type: "pointerover" | "pointerout") =>
  act(() => void toast().dispatchEvent(new PointerEvent(type, { bubbles: true })));

beforeAll(async () => {
  GlobalRegistrator.register();
  // react-dom decides at import whether a DOM exists, and other test files share that module.
  ({ createRoot } = await import("react-dom/client"));
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
});

afterAll(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });
  await GlobalRegistrator.unregister();
});

beforeEach(() => {
  jest.useFakeTimers();
  dismissed = 0;
  undone = 0;
  document.body.innerHTML = "<input /><div></div>";
  document.querySelector("input")?.focus();
  root = createRoot(document.querySelector("div") as HTMLDivElement);
  act(() =>
    root.render(
      createElement(
        I18nProvider,
        null,
        createElement(UndoToast, {
          message: "Tended Water plants",
          onUndo: () => undone++,
          onDismiss: () => dismissed++,
        }),
      ),
    ),
  );
});

afterEach(() => {
  act(() => root.unmount());
  jest.useRealTimers();
});

describe("UndoToast", () => {
  it("dismisses after six seconds without taking focus", () => {
    const input = document.querySelector("input");
    expect(document.activeElement).toBe(input);
    wait(6000);
    expect(dismissed).toBe(1);
    expect(document.activeElement).toBe(input);
  });

  it("keeps a focused Undo until focus leaves, and still undoes", () => {
    act(() => button().focus());
    wait(60_000);
    expect(dismissed).toBe(0);
    act(() => button().click());
    expect(undone).toBe(1);
    act(() => button().blur());
    wait(6000);
    expect(dismissed).toBe(1);
  });

  it("stays held when the window loses focus but Undo keeps it", () => {
    act(() => button().focus());
    act(() => void button().dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    wait(60_000);
    expect(dismissed).toBe(0);
  });

  it("pauses while hovered and restarts afterwards", () => {
    wait(5000);
    pointer("pointerover");
    wait(60_000);
    expect(dismissed).toBe(0);
    pointer("pointerout");
    wait(5999);
    expect(dismissed).toBe(0);
    wait(1);
    expect(dismissed).toBe(1);
  });
});
