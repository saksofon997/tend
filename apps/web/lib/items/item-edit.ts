import type { ItemFormValues } from "@/components/forms/item-form";
import type { ItemResponse } from "@/lib/items/serialize";
import { dateInputToIso } from "@/lib/onboarding/constants";
import { calendarDateString } from "@tend/domain";

export function itemEditValues(item: ItemResponse, timeZone: string): ItemFormValues {
  return {
    name: item.name,
    type: item.type,
    rhythmDays: item.rhythmDays,
    lifeArea: item.lifeArea,
    lastTendedDate: item.lastTendedAt
      ? calendarDateString(new Date(item.lastTendedAt), timeZone)
      : "",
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
