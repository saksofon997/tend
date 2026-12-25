import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import "../helpers/nativeModuleMocks";
import { todayDateInputValue } from "@/constants";
import type { TendApi } from "@api/tendApi";
import { shiftCalendarDate } from "@tend/domain";
import { Children, type ReactNode, type Ref, useImperativeHandle, useState } from "react";
import { type ReactTestInstance, type ReactTestRenderer, act, create } from "react-test-renderer";

let selectPage: (index: number) => void;
let shownPage = 0;
let pageCount = 0;

mock.module("react-native-pager-view", () => ({
  default: function Pager({
    children,
    initialPage,
    onPageSelected,
    ref,
  }: {
    children: ReactNode;
    initialPage: number;
    onPageSelected: (event: { nativeEvent: { position: number } }) => void;
    ref: Ref<unknown>;
  }) {
    pageCount = Children.count(children);
    selectPage = (index) => {
      shownPage = index;
      onPageSelected({ nativeEvent: { position: index } });
    };
    useState(() => {
      shownPage = initialPage;
    });
    useImperativeHandle(ref, () => {
      const setPage = (index: number) => selectPage(index);
      return { setPage, setPageWithoutAnimation: setPage };
    });
    return children;
  },
}));
mock.module("@components/date-picker-field", () => ({ DatePickerField: "DatePickerField" }));

const today = todayDateInputValue();
const daysAgo = (days: number) => shiftCalendarDate(today, -days);
const years = Array.from({ length: 1000 }, (_, index) => ({
  entryDate: daysAgo(index),
  body: `Note ${index}`,
}));

let screen: ReactTestRenderer;
const frames = new Map<number, () => void>();
let lastFrame = 0;
const globals = globalThis as unknown as Record<string, unknown>;
const originalGlobals = {
  IS_REACT_ACT_ENVIRONMENT: globals.IS_REACT_ACT_ENVIRONMENT,
  requestAnimationFrame: globals.requestAnimationFrame,
  cancelAnimationFrame: globals.cancelAnimationFrame,
};

beforeEach(() => {
  frames.clear();
  globals.IS_REACT_ACT_ENVIRONMENT = true;
  globals.requestAnimationFrame = (callback: () => void) => {
    lastFrame += 1;
    frames.set(lastFrame, callback);
    return lastFrame;
  };
  globals.cancelAnimationFrame = (id: number) => frames.delete(id);
});

afterEach(async () => {
  await act(async () => screen.unmount());
  Object.assign(globals, originalGlobals);
});

async function open(entries: typeof years) {
  const { ReflectionsScreen } = await import("@screens/reflections-screen");
  const api = { listReflections: async () => ({ entries }) } as unknown as TendApi;
  await act(async () => {
    screen = create(<ReflectionsScreen api={api} />);
  });
}

const byType = (type: string) => screen.root.findAll((node) => (node.type as unknown) === type);
const editors = () => byType("TextInput");

function shownEditor(): ReactTestInstance {
  const pager = screen.root.find((node) => typeof node.props.onPageSelected === "function");
  const page = pager.props.children[shownPage];
  return screen.root
    .find((node) => node.props.entryDate === page.key)
    .find((node) => (node.type as unknown) === "TextInput");
}

async function flushFrames() {
  await act(async () => {
    const due = [...frames.values()];
    frames.clear();
    for (const frame of due) {
      frame();
    }
  });
}

async function jumpTo(date: string) {
  await act(async () => byType("DatePickerField")[0]?.props.onChange(date));
  await flushFrames();
}

async function type(body: string) {
  await act(async () => shownEditor().props.onChangeText(body));
}

async function swipe(by: number) {
  await act(async () => selectPage(shownPage + by));
  await flushFrames();
}

describe("reflection notebook with years of entries", () => {
  it("mounts editors only around the selected day", async () => {
    await open(years);

    expect(pageCount).toBe(1000);
    expect(editors()).toHaveLength(3);
    for (let step = 0; step < 6; step += 1) {
      await swipe(-1);
      expect(editors().length).toBeLessThanOrEqual(5);
      expect(shownEditor().props.value).toBe(`Note ${step + 1}`);
    }
  });

  it("does not rebuild the pages while typing", async () => {
    await open(years);
    const pager = () => screen.root.find((node) => typeof node.props.onPageSelected === "function");
    const before = pager().props.children;

    await type("a");
    await type("ab");

    expect(shownEditor().props.value).toBe("ab");
    expect(pager().props.children).toBe(before);
  });

  it("keeps an unsaved draft after its editor is unmounted and remounted", async () => {
    await open(years);
    await type("Still here");

    await jumpTo(daysAgo(500));
    expect(editors()).toHaveLength(5);
    expect(shownEditor().props.value).toBe("Note 500");

    await jumpTo(today);
    expect(shownEditor().props.value).toBe("Still here");
  });

  it("lands on an older unwritten day and keeps what is written there", async () => {
    await open(years.filter((_, index) => index % 2 === 0));

    await jumpTo(daysAgo(601));
    expect(shownEditor().props.value).toBe("");
    await type("Filled in later");

    await jumpTo(daysAgo(1501));
    expect(shownEditor().props.value).toBe("");
    await jumpTo(daysAgo(601));
    expect(shownEditor().props.value).toBe("Filled in later");
  });

  it("stays on the swiped-to day when a blank older page drops out", async () => {
    await open(years.slice(0, 10));
    await jumpTo(daysAgo(200));

    await swipe(1);

    expect(shownPage).toBe(0);
    expect(shownEditor().props.value).toBe("");
    expect(byType("DatePickerField")[0]?.props.value).toBe(daysAgo(29));
  });
});
