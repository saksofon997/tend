import { describe, expect, it } from "bun:test";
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
    let customDraft: string | null = "";
    let value = 7;
    function renderPicker() {
      return RhythmPicker({
        value,
        customDraft,
        onSelectPreset(days) {
          value = days;
          customDraft = null;
        },
        onChangeCustomDraft(draft) {
          customDraft = draft;
        },
      }).props.children;
    }

    for (const draft of ["1", "14", "", "7", "70", "", "366"]) {
      const [, field] = renderPicker();
      field.props.children[0].props.onChangeText(draft);
      const [chipRow, updatedField] = renderPicker();
      const [presets, customChip] = chipRow.props.children;
      expect(customChip.props.selected).toBe(true);
      expect(
        presets.every((preset: { props: { selected: boolean } }) => !preset.props.selected),
      ).toBe(true);
      expect(updatedField.props.children[0].props.value).toBe(draft);
    }

    const [chipRow] = renderPicker();
    chipRow.props.children[0][0].props.onPress();
    expect(value).toBe(1);
    expect(renderPicker()[1]).toBeNull();
  });
});
