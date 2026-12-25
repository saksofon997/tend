import type { ItemResponse, TendEventResponse } from "@/types";
import { ApiError } from "@api/apiError";
import type { TendApi } from "@api/tendApi";

type SavedTend = { item: ItemResponse; event: TendEventResponse };
export type Undoable = { eventId: string; name: string };

/** Outlives the Home screen, which unmounts on every tab switch while a save may still be out. */
const pendingTends = new WeakMap<object, Map<string, Promise<SavedTend>>>();

export function isTendPending(api: Pick<TendApi, "tendItem">, itemId: string): boolean {
  return pendingTends.get(api)?.has(itemId) ?? false;
}

/** Asking again while a tend is still being saved joins that save instead of adding another. */
export function sendTend(api: Pick<TendApi, "tendItem">, itemId: string): Promise<SavedTend> {
  const pending = pendingTends.get(api) ?? new Map<string, Promise<SavedTend>>();
  pendingTends.set(api, pending);
  const running = pending.get(itemId);
  if (running) {
    return running;
  }
  const request = api.tendItem(itemId).finally(() => pending.delete(itemId));
  pending.set(itemId, request);
  return request;
}

/** Null when the tend is already gone, as after an Undo whose reply was lost. */
export async function removeTend(
  api: Pick<TendApi, "deleteActivity">,
  eventId: string,
): Promise<ItemResponse | null> {
  try {
    return (await api.deleteActivity(eventId)).item;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

/** Offers a failed Undo again, as a new object so its time restarts, unless a newer tend is up. */
export function undoableAfterFailure(current: Undoable | null, failed: Undoable): Undoable {
  return current && current.eventId !== failed.eventId ? current : { ...failed };
}
