import { expect, it, mock, spyOn } from "bun:test";
import { todayDateInputValue } from "@/constants";
import { TendApi } from "@api/tendApi";
import { t } from "@i18n";
import { type ReactTestRenderer, act, create } from "react-test-renderer";

mock.module("@components/date-picker-field", () => ({ DatePickerField: "DatePickerField" }));
mock.module("react-native-pager-view", () => ({ default: "PagerView" }));

const { ReflectionsScreen } = await import("@screens/reflections-screen");

it("keeps a saved reflection out of reach of autosave until retry loads its text", async () => {
  const today = todayDateInputValue();
  const body = "A quiet walk before breakfast.";
  const entry = { id: "1", entryDate: today, body, createdAt: today, updatedAt: today };
  const retry = Promise.withResolvers<{ entries: (typeof entry)[] }>();
  const api = await TendApi.load();
  const listReflections = spyOn(api, "listReflections")
    .mockRejectedValueOnce(new Error("Network request failed"))
    .mockReturnValueOnce(retry.promise);
  const saveReflection = spyOn(api.reflectionWriter, "write").mockResolvedValue({ entry });

  const actEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const previousActEnvironment = actEnvironment.IS_REACT_ACT_ENVIRONMENT;
  actEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
  let screen: ReactTestRenderer | undefined;

  try {
    await act(async () => {
      screen = create(<ReflectionsScreen api={api} />);
    });
    if (!screen) {
      throw new Error("Reflections screen did not mount");
    }

    const root = screen.root;
    expect(root.findAllByType("TextInput")).toHaveLength(0);
    expect(
      root.findByProps({
        accessibilityLiveRegion: "polite",
        children: t("errors.reflections.load"),
      }),
    ).toBeDefined();

    await act(async () => {
      root
        .findByProps({ accessibilityRole: "button", accessibilityLabel: t("reflections.retry") })
        .props.onPress();
    });
    expect(listReflections).toHaveBeenCalledTimes(2);
    expect(root.findAllByType("TextInput")).toHaveLength(0);
    expect(saveReflection).not.toHaveBeenCalled();

    await act(async () => {
      retry.resolve({ entries: [entry] });
    });
    const editor = root.findAllByType("TextInput").find((input) => input.props.value === body);
    expect(editor?.props.onChangeText).toBeFunction();
    expect(saveReflection).not.toHaveBeenCalled();
  } finally {
    await act(async () => screen?.unmount());
    actEnvironment.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  }
});
