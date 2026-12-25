export interface PresenceEntry<T extends { id: string }> {
  value: T;
  leaving: boolean;
  appear: boolean;
}

export interface Presence<T extends { id: string }> {
  values: T[];
  motionKey: string | null;
  entries: PresenceEntry<T>[];
  /** Whether the latest change came from a new motionKey, so it should be eased. */
  eased: boolean;
}

export function createPresence<T extends { id: string }>(
  values: T[],
  motionKey: string | null,
): Presence<T> {
  return {
    values,
    motionKey,
    entries: values.map((value) => ({ value, leaving: false, appear: false })),
    eased: false,
  };
}

export function advancePresence<T extends { id: string }>(
  previous: Presence<T>,
  values: T[],
  motionKey: string | null,
  { reduceMotion, rowsVisible }: { reduceMotion: boolean; rowsVisible: boolean },
): Presence<T> {
  const keyChanged = previous.motionKey !== motionKey;
  const eased = !reduceMotion && (keyChanged || (previous.eased && sameIds(previous, values)));

  // An emptied list leaves as a whole, so its rows stay as they were while it does.
  if (values.length === 0) {
    return { values, motionKey, entries: previous.entries, eased };
  }

  const known = new Map(
    previous.values.length === 0
      ? []
      : previous.entries.map((entry) => [entry.value.id, entry] as const),
  );
  const animateRows = eased && keyChanged && rowsVisible && known.size > 0;
  const entries: PresenceEntry<T>[] = values.map((value) => {
    const before = known.get(value.id);
    const appear = animateRows ? !before || before.appear : !keyChanged && !!before?.appear;
    return { value, leaving: false, appear };
  });

  const keepLeaving = animateRows || (!reduceMotion && !keyChanged);
  if (keepLeaving) {
    const present = new Set(values.map((value) => value.id));
    let after = 0;
    for (const entry of known.values()) {
      const index = entries.findIndex((next) => next.value.id === entry.value.id);
      if (index >= 0) {
        after = index + 1;
      } else if (animateRows || entry.leaving) {
        entries.splice(after, 0, { ...entry, leaving: true });
        after += 1;
      }
    }
  }

  return { values, motionKey, entries, eased };
}

export function settlePresence<T extends { id: string }>(
  presence: Presence<T>,
  id: string,
): Presence<T> {
  return {
    ...presence,
    entries: presence.entries
      .filter((entry) => entry.value.id !== id || !entry.leaving)
      .map((entry) => (entry.value.id === id ? { ...entry, appear: false } : entry)),
  };
}

function sameIds<T extends { id: string }>(previous: Presence<T>, values: T[]) {
  return (
    previous.values.length === values.length &&
    values.every((value, index) => previous.values[index]?.id === value.id)
  );
}
