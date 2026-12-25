import type { ItemResponse } from "@/types";
import type { LifeArea } from "@tend/domain";

export const ARRIVAL_HOLD_MS = 800;
export const ARRIVAL_FADE_MS = 400;

/** Care that was just saved and has not been shown on Home yet. */
export interface Arrival {
  itemId: string;
  name: string;
}

export async function saveNewCare(
  create: () => Promise<{ item: ItemResponse }>,
  onArrived: (arrival: Arrival) => void,
) {
  const { item } = await create();
  onArrived({ itemId: item.id, name: item.name });
}

export function resolveArrival(
  arrival: Arrival | null,
  home: { items: ItemResponse[]; loading: boolean; filter: LifeArea | null },
): { kind: "wait" } | { kind: "hidden" | "reveal"; item: ItemResponse } {
  const item =
    arrival && !home.loading
      ? home.items.find((candidate) => candidate.id === arrival.itemId)
      : undefined;

  if (!item) {
    return { kind: "wait" };
  }

  const hidden = home.filter !== null && item.lifeArea !== home.filter;
  return { kind: hidden ? "hidden" : "reveal", item };
}

export function createAnnounceOnce(announce: (message: string) => void) {
  let lastItemId: string | null = null;

  return (itemId: string, message: string) => {
    if (itemId !== lastItemId) {
      lastItemId = itemId;
      announce(message);
    }
  };
}

interface Fade {
  start: (onEnd: (result: { finished: boolean }) => void) => void;
  stop: () => void;
}

/** Returns a stop function that leaves the card on plain paper. */
export function softenHighlight(
  highlight: { setValue: (value: number) => void },
  fade: Fade,
  onSettled: () => void,
) {
  highlight.setValue(1);
  fade.start(({ finished }) => {
    if (finished) {
      onSettled();
    }
  });

  return () => {
    fade.stop();
    highlight.setValue(0);
  };
}
