import { presetLabel } from "@i18n";
import type { TendPreset } from "@tend/domain";
import type { ItemFormValues } from "@utils/itemFormValidation";

export function presetFormValues(preset: TendPreset, todayDate: string): ItemFormValues {
  return {
    name: presetLabel(preset.name),
    type: preset.type,
    rhythmDays: preset.rhythmDays,
    lifeArea: preset.lifeArea,
    lastTendedDate: todayDate,
    sharedWithEmail: "",
  };
}
