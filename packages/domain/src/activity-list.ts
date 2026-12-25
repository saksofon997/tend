interface ActivityListEntry {
  id: string;
  tendedAt: string;
}

export interface ActivityList<Entry extends ActivityListEntry, Filters> {
  entries: Entry[];
  nextCursor: string | null;
  /** The look-up these entries answer, compared by reference. */
  filters: Filters;
}

/** Newest first, then highest id. Must match the order the activity API pages through. */
export function compareActivityEntries(left: ActivityListEntry, right: ActivityListEntry): number {
  const byTime = Date.parse(right.tendedAt) - Date.parse(left.tendedAt);
  if (byTime !== 0) {
    return byTime;
  }
  if (left.id === right.id) {
    return 0;
  }
  return left.id < right.id ? 1 : -1;
}

/**
 * Adds an older page to the list it was requested from. A page for a list that has since been
 * replaced (new filters, or already continued) is dropped.
 */
export function appendActivityPage<Entry extends ActivityListEntry, Filters>(
  current: ActivityList<Entry, Filters>,
  requested: ActivityList<Entry, Filters>,
  page: { entries: Entry[]; nextCursor: string | null },
): ActivityList<Entry, Filters> {
  if (current.filters !== requested.filters || current.nextCursor !== requested.nextCursor) {
    return current;
  }

  // An entry whose date was corrected after loading can come back in a later page.
  const loadedIds = new Set(current.entries.map((entry) => entry.id));
  const olderEntries = page.entries.filter((entry) => !loadedIds.has(entry.id));

  return {
    ...current,
    entries: [...current.entries, ...olderEntries].sort(compareActivityEntries),
    nextCursor: page.nextCursor,
  };
}
