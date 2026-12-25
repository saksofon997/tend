import type { ItemResponse } from "@/types";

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
