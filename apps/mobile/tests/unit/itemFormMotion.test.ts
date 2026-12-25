import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createElement, useState } from "react";
import type { ReactTestInstance, ReactTestRenderer } from "react-test-renderer";
import { announcements, keyboardState, motionState } from "../helpers/nativeModuleMocks";

mock.module("lucide-react-native", () =>
  Object.fromEntries(
    [
      "Baby",
      "Calendar",
      "Car",
      "ChevronDown",
      "CircleDot",
      "CookingPot",
      "Feather",
      "FileText",
      "Flower2",
      "Hammer",
      "Heart",
      "HeartPulse",
      "House",
      "MessageCircleHeart",
      "PawPrint",
      "Sprout",
      "TreePine",
      "Wallet",
    ].map((name) => [name, name]),
  ),
);
mock.module("@react-native-community/datetimepicker", () => ({ default: "DateTimePicker" }));

Object.assign(globalThis, {
  IS_REACT_ACT_ENVIRONMENT: true,
  requestAnimationFrame: (callback: () => void) => setTimeout(callback, 0),
  cancelAnimationFrame: clearTimeout,
});

const { act, create } = await import("react-test-renderer");
const { ItemForm } = await import("../../src/components/item-form");
const { t } = await import("../../src/i18n");

const focused: string[] = [];
const mounts: string[] = [];
const scrolls: boolean[] = [];
let collapses = 0;
let renderer: ReactTestRenderer;

beforeEach(() => {
  motionState.reduced = false;
  motionState.started.length = 0;
  keyboardState.visible = false;
  keyboardState.dismissed = 0;
  announcements.length = 0;
  focused.length = 0;
  mounts.length = 0;
  scrolls.length = 0;
  collapses = 0;
});

afterEach(() => act(() => renderer.unmount()));

function Harness({ email = "", formError }: { email?: string; formError?: string }) {
  const [values, setValues] = useState({
    name: "Call Ana",
    type: "want" as const,
    rhythmDays: 7,
    lifeArea: null,
    lastTendedDate: "2026-01-01",
    sharedWithEmail: email,
  });
  return createElement(ItemForm, {
    values,
    onChange: (patch) => setValues((current) => ({ ...current, ...(patch as typeof current) })),
    onSubmit: () => undefined,
    onRevealError: (_field, animated) => scrolls.push(animated),
    onBeforeCollapse: () => {
      collapses += 1;
    },
    submitLabel: "Save",
    submittingLabel: "Saving",
    formError,
    foldOptional: true,
  });
}

async function render(props: { email?: string; formError?: string } = {}) {
  await act(async () => {
    renderer = create(createElement(Harness, props), {
      createNodeMock: (element) => {
        const label = (element.props as { accessibilityLabel?: string }).accessibilityLabel ?? "";
        mounts.push(label);
        return { focus: () => focused.push(label) };
      },
    });
  });
  motionState.started.length = 0;
}

const hosts = (type: string) => renderer.root.findAll((node) => (node.type as unknown) === type);
const input = (label: string) =>
  hosts("TextInput").find((node) => node.props.accessibilityLabel === label);
const email = () => input(t("items.add.sharedWith.label"));
const days = () => input(t("items.add.rhythm.customLabel"));
const textOf = (node: ReactTestInstance) => node.findAll((n) => (n.type as unknown) === "Text");
const pressable = (label: string) =>
  hosts("Pressable").find((node) =>
    textOf(node).some((text) => text.props.children === label),
  ) as ReactTestInstance;
const press = (label: string) => act(async () => pressable(label).props.onPress());
const more = () => press(t("items.add.moreOptions"));
const layoutAll = () =>
  act(async () => {
    for (const view of hosts("View")) {
      view.props.onLayout?.({ nativeEvent: { layout: { height: 200 } } });
    }
  });
const finish = () =>
  act(async () => {
    for (const animation of motionState.started.splice(0)) {
      if (!animation.stopped) animation.finish();
    }
  });
const nextFrame = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 5)));
const save = () => act(async () => hosts("TouchableOpacity")[0].props.onPress());

describe("item form motion", () => {
  it("keeps the same input mounted through rapid More options toggles", async () => {
    await render();
    await more();
    await layoutAll();

    await more();
    await more();
    await more();
    await more();

    expect(mounts.filter((label) => label === t("items.add.sharedWith.label"))).toHaveLength(1);
    expect(pressable(t("items.add.moreOptions")).props.accessibilityState.expanded).toBe(true);
    await finish();
    expect(email()).toBeDefined();
  });

  it("unmounts collapsed options only once they come to rest", async () => {
    await render();
    await more();
    await layoutAll();
    await finish();
    motionState.started.length = 0;

    await more();

    expect(collapses).toBe(1);
    expect(email()).toBeDefined();
    expect(motionState.started.map((animation) => animation.toValue)).toEqual([0, 0]);
    await finish();
    expect(email()).toBeUndefined();
  });

  it("does not animate while typing", async () => {
    await render();
    await press(t("items.add.rhythm.custom"));
    await layoutAll();
    await finish();

    await act(async () => days()?.props.onChangeText("1"));
    await act(async () => days()?.props.onChangeText("14"));
    await layoutAll();

    expect(motionState.started).toHaveLength(0);
  });

  it("closes Custom without letting late typing select it again", async () => {
    await render();
    await press(t("items.add.rhythm.custom"));
    await layoutAll();
    await finish();
    await act(async () => days()?.props.onChangeText("45"));

    await press(t("items.add.rhythm.weekly"));
    await act(async () => days()?.props.onChangeText("450"));

    expect(collapses).toBe(1);
    expect(days()?.props.value).toBe("45");
    await finish();
    expect(days()).toBeUndefined();
  });

  it("jumps to the final state when reduced motion is switched on mid-transition", async () => {
    await render();
    await more();
    await layoutAll();
    await more();

    await act(async () => {
      for (const listener of motionState.listeners) listener(true);
    });

    expect(email()).toBeUndefined();
    motionState.started.length = 0;
    await more();
    expect(motionState.started).toHaveLength(0);
    expect(email()).toBeDefined();
  });
});

describe("item form errors", () => {
  it("scrolls once the section has opened and focuses the field if the keyboard is up", async () => {
    keyboardState.visible = true;
    await render({ email: "nope" });

    await save();
    await layoutAll();
    await nextFrame();
    expect(scrolls).toEqual([]);

    await finish();
    await nextFrame();

    expect(scrolls).toEqual([true]);
    expect(focused).toEqual([t("items.add.sharedWith.label")]);
    expect(keyboardState.dismissed).toBe(0);
    expect(announcements).toEqual([t("errors.item.friendEmailInvalid")]);
  });

  it("leaves a closed keyboard closed and scrolls at once with reduced motion", async () => {
    motionState.reduced = true;
    await render({ email: "nope" });

    await save();
    await nextFrame();

    expect(scrolls).toEqual([false]);
    expect(focused).toEqual([]);
    expect(motionState.started).toHaveLength(0);
  });

  it("shows a save error", async () => {
    await render({ formError: "Could not save" });

    expect(hosts("Text").some((text) => text.props.children === "Could not save")).toBe(true);
  });
});
