import type { ItemResponse } from "@/types";
import { compareForHome } from "@tend/domain";

/** Whether the change puts the row in another group or at another place among `items`. */
export function changesPlace(items: ItemResponse[], next: ItemResponse): boolean {
  const place = (list: ItemResponse[]) =>
    [...list].sort(compareForHome).findIndex(({ id }) => id === next.id);
  const previous = items.find(({ id }) => id === next.id);
  return previous?.status !== next.status || place(items) !== place(replaceItem(items, next));
}

export function replaceItem(items: ItemResponse[], next: ItemResponse): ItemResponse[] {
  return items.map((item) => (item.id === next.id ? next : item));
}

/** Rows still sliding away keep their place, even if a refresh already counts them as tended. */
export function mergeLoadedItems(
  current: ItemResponse[],
  loaded: ItemResponse[],
  leaving: ReadonlySet<string>,
): ItemResponse[] {
  return loaded.map((item) =>
    leaving.has(item.id) ? (current.find(({ id }) => id === item.id) ?? item) : item,
  );
}
