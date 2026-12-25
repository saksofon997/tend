import { describe, expect, it } from "bun:test";
import { createElement } from "react";
import { type ReactTestRenderer, act, create } from "react-test-renderer";
import { t } from "../../src/i18n";
import "../helpers/nativeModuleMocks";
import { type ItemFormValues, prepareItemFormSubmission } from "../../src/utils/itemFormValidation";

const today = "2026-06-17";
const values: ItemFormValues = {
  name: "Water plants",
  type: "want",
  rhythmDays: 7,
  lifeArea: null,
  lastTendedDate: today,
  sharedWithEmail: "",
};

describe("custom rhythm submission", () => {
  it.each(["1", "14", "7", "70", "001", "365"])("uses the visible draft %s", (draft) => {
    expect(prepareItemFormSubmission(values, today, draft)).toEqual({
      values: { ...values, rhythmDays: Number(draft) },
    });
  });

  it.each([
    ["", "errors.item.rhythmMin"],
    ["0", "errors.item.rhythmMin"],
    ["366", "errors.item.rhythmMax"],
    ["1.4", "errors.item.rhythmInteger"],
    ["7e1", "errors.item.rhythmInteger"],
  ] as const)("blocks saving %j instead of using the previous rhythm", (draft, error) => {
    expect(prepareItemFormSubmission(values, today, draft)).toEqual({
      errors: { rhythmDays: t(error) },
    });
  });

  it("uses the selected preset when there is no custom draft", () => {
    expect(prepareItemFormSubmission(values, today, null)).toEqual({ values });
  });
});

describe("RhythmPicker", () => {
  it("keeps Custom selected through edits that pass through preset values", async () => {
    const { RhythmPicker } = await import("../../src/components/rhythm-picker");
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    let customDraft: string | null = "";
    let value = 7;
    function picker() {
      return createElement(RhythmPicker, {
        value,
        customDraft,
        onSelectPreset(days: number) {
          value = days;
          customDraft = null;
        },
        onChangeCustomDraft(draft: string) {
          customDraft = draft;
        },
      });
    }
    let renderer!: ReactTestRenderer;
    await act(async () => {
      renderer = create(picker());
    });
    const rerender = () => act(async () => renderer.update(picker()));
    const hosts = (type: string) =>
      renderer.root.findAll((node) => (node.type as unknown) === type);
    const selected = () => hosts("Pressable").map((chip) => chip.props.accessibilityState.selected);

    for (const draft of ["1", "14", "", "7", "70", "", "366"]) {
      await act(async () => hosts("TextInput")[0].props.onChangeText(draft));
      await rerender();

      expect(selected().indexOf(true)).toBe(selected().length - 1);
      expect(hosts("TextInput")[0].props.value).toBe(draft);
    }

    await act(async () => hosts("Pressable")[0].props.onPress());
    await rerender();
    expect(value).toBe(1);
    expect(selected().indexOf(true)).toBe(0);
    await act(async () => renderer.unmount());
  });
});
