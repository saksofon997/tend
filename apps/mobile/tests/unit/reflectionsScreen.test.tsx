import { expect, it, mock } from "bun:test";
import "../helpers/nativeModuleMocks";
import { todayDateInputValue } from "@/constants";
import type { TendApi } from "@api/tendApi";
import { shiftCalendarDate } from "@tend/domain";
import { formatDisplayDate } from "@utils/dates";
import { Children, type ReactNode, type Ref, useImperativeHandle, useState } from "react";
import { Pressable, TextInput } from "react-native";
import { type ReactTestRenderer, act, create } from "react-test-renderer";

mock.module("@react-native-community/datetimepicker", () => ({
  default: () => null,
}));
mock.module("lucide-react-native", () => ({
  Calendar: () => null,
}));
mock.module("react-native-pager-view", () => ({
  default: function NativePager({
    children,
    initialPage,
    onPageSelected,
    ref,
  }: {
    children: ReactNode;
    initialPage: number;
    onPageSelected: (event: { nativeEvent: { position: number } }) => void;
    ref: Ref<{
      setPage: (index: number) => void;
      setPageWithoutAnimation: (index: number) => void;
    }>;
  }) {
    const [position, setPosition] = useState(initialPage);
    const pages = Children.toArray(children);
    useImperativeHandle(ref, () => {
      function selectPage(index: number) {
        expect(pages[index]).toBeDefined();
        setPosition(index);
        onPageSelected({ nativeEvent: { position: index } });
      }
      return { setPage: selectPage, setPageWithoutAnimation: selectPage };
    });
    return pages[position];
  },
}));

it("opens and saves an unwritten page 45 days ago and returns to Today", async () => {
  const { default: DateTimePicker } = await import("@react-native-community/datetimepicker");
  const { ReflectionsScreen } = await import("@screens/reflections-screen");
  const today = todayDateInputValue();
  const olderDate = shiftCalendarDate(today, -45);
  const olderDay = new Date(`${olderDate}T12:00:00`);
  const previousGlobals = {
    IS_REACT_ACT_ENVIRONMENT: Object.getOwnPropertyDescriptor(
      globalThis,
      "IS_REACT_ACT_ENVIRONMENT",
    ),
    requestAnimationFrame: Object.getOwnPropertyDescriptor(globalThis, "requestAnimationFrame"),
    cancelAnimationFrame: Object.getOwnPropertyDescriptor(globalThis, "cancelAnimationFrame"),
  };
  let frame: FrameRequestCallback | undefined;
  function flushFrame() {
    const callback = frame;
    frame = undefined;
    callback?.(performance.now());
  }
  Object.assign(globalThis, {
    IS_REACT_ACT_ENVIRONMENT: true,
    requestAnimationFrame: (callback: FrameRequestCallback) => {
      frame = callback;
      return 1;
    },
    cancelAnimationFrame: () => {
      frame = undefined;
    },
  });

  const saved = Promise.withResolvers<void>();
  const saveReflection = mock(async (entryDate: string, body: string) => {
    saved.resolve();
    const timestamp = new Date().toISOString();
    return {
      entry: { id: entryDate, entryDate, body, createdAt: timestamp, updatedAt: timestamp },
    };
  });
  const api = { listReflections: async () => ({ entries: [] }), saveReflection };
  let screen: ReactTestRenderer | undefined;
  try {
    await act(async () => {
      screen = create(<ReflectionsScreen api={api as unknown as TendApi} />);
    });
    if (!screen) {
      throw new Error("Reflection screen did not mount");
    }
    const { root } = screen;
    const pickerButton = root
      .findAllByType(Pressable)
      .find((button) => button.props.accessibilityLabel);
    await act(() => pickerButton?.props.onPress());
    await act(() => root.findByType(DateTimePicker).props.onChange({ type: "set" }, olderDay));
    await act(flushFrame);

    expect(pickerButton?.findByProps({ children: formatDisplayDate(olderDate) })).toBeDefined();
    const visiblePage = root.findByType(TextInput);
    expect(
      visiblePage.parent?.parent?.findByProps({ children: formatDisplayDate(olderDate) }),
    ).toBeDefined();
    expect(visiblePage.props.value).toBe("");

    await act(async () => {
      visiblePage.props.onChangeText("A note for the older date");
      await saved.promise;
    });
    expect(saveReflection).toHaveBeenCalledWith(olderDate, "A note for the older date");

    await act(() => root.findByProps({ children: "Today's page" }).parent?.props.onPress());
    await act(flushFrame);
    expect(pickerButton?.findByProps({ children: formatDisplayDate(today) })).toBeDefined();
    expect(root.findByType(TextInput).props.value).toBe("");
    expect(root.findByProps({ children: "Today" })).toBeDefined();
  } finally {
    await act(() => screen?.unmount());
    for (const [name, descriptor] of Object.entries(previousGlobals)) {
      if (descriptor) {
        Object.defineProperty(globalThis, name, descriptor);
      } else {
        Reflect.deleteProperty(globalThis, name);
      }
    }
  }
});
