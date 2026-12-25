import { isoToDateInputValue } from "@/constants";
import type { ItemResponse } from "@/types";
import type { LifeArea, TendItemType } from "@tend/domain";

export interface ItemFormValues {
  name: string;
  type: TendItemType;
  rhythmDays: number;
  lifeArea: LifeArea | null;
  lastTendedDate: string;
  sharedWithEmail: string;
}

export function itemFormValuesFromItem(item: ItemResponse): ItemFormValues {
  return {
    name: item.name,
    type: item.type,
    rhythmDays: item.rhythmDays,
    lifeArea: item.lifeArea,
    lastTendedDate: isoToDateInputValue(item.lastTendedAt),
    sharedWithEmail: item.sharedWith?.email ?? "",
  };
}

export function hasItemFormChanges(initial: ItemFormValues, current: ItemFormValues): boolean {
  return (
    initial.name.trim() !== current.name.trim() ||
    initial.type !== current.type ||
    initial.rhythmDays !== current.rhythmDays ||
    initial.lifeArea !== current.lifeArea ||
    initial.lastTendedDate !== current.lastTendedDate ||
    initial.sharedWithEmail.trim() !== current.sharedWithEmail.trim()
  );
}
