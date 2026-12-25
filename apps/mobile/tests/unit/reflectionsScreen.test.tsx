import { expect, it, mock } from "bun:test";
import "../helpers/nativeModuleMocks";
import { todayDateInputValue } from "@/constants";
import type { TendApi } from "@api/tendApi";
import { act, create } from "react-test-renderer";

mock.module("react-native-pager-view", () => ({ default: "PagerView" }));
mock.module("@components/date-picker-field", () => ({ DatePickerField: "DatePickerField" }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("keeps the last sentence when the tab changes before autosave and reopens", async () => {
  const { ReflectionsScreen } = await import("@screens/reflections-screen");
  const today = todayDateInputValue();
  const stored = new Map<string, string>();
  const api = {
    listReflections: async () => ({
      entries: [...stored].map(([entryDate, body]) => ({ entryDate, body })),
    }),
    saveReflection: async (_userId: string, entryDate: string, body: string) => {
      stored.set(entryDate, body);
      return { entry: null };
    },
  } as unknown as TendApi;

  async function openTab() {
    let screen!: ReturnType<typeof create>;
    await act(async () => {
      screen = create(<ReflectionsScreen api={api} userId="screen-user" />);
    });
    return {
      todaysLeaf: () =>
        screen.root.findAll((node) => (node.type as unknown) === "TextInput").at(-1),
      leave: () => act(async () => screen.unmount()),
    };
  }

  const first = await openTab();
  await act(async () => first.todaysLeaf()?.props.onChangeText("One last sentence."));
  expect(stored.size).toBe(0);
  await first.leave();
  expect(stored.get(today)).toBe("One last sentence.");

  const reopened = await openTab();
  expect(reopened.todaysLeaf()?.props.value).toBe("One last sentence.");
  await reopened.leave();
});
