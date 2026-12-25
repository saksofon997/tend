import { dateInputToIso, isoToDateInputValue } from "@/constants";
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
    lastTendedDate: item.lastTendedAt ? isoToDateInputValue(item.lastTendedAt) : "",
    sharedWithEmail: item.sharedWith?.email ?? "",
  };
}

/** `opened` holds the values the form started with, not the item as it is now. */
export function itemUpdateBody(values: ItemFormValues, opened: ItemFormValues) {
  return {
    name: values.name.trim(),
    type: values.type,
    rhythmDays: values.rhythmDays,
    lifeArea: values.lifeArea,
    sharedWithEmail: values.sharedWithEmail.trim() || null,
    // Any date sent here can log or move a tend, so an untouched one stays out of the request.
    ...(values.lastTendedDate && values.lastTendedDate !== opened.lastTendedDate
      ? { lastTendedAt: dateInputToIso(values.lastTendedDate) }
      : {}),
  };
}
