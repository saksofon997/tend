export function getAttentionSectionDefaults(
  needsAttentionCount: number,
  gettingStaleCount: number,
) {
  const needsAttentionExpanded = needsAttentionCount > 0;

  return {
    needsAttention: needsAttentionExpanded,
    gettingStale: !needsAttentionExpanded && gettingStaleCount > 0,
    lookingGood: !needsAttentionExpanded && gettingStaleCount === 0,
  } as const;
}

const SECTION_ORDER = ["needsAttention", "gettingStale", "lookingGood"] as const;

export type AttentionSectionKey = (typeof SECTION_ORDER)[number];

/** The section whose first card leads the list. */
export function getLeadingSection(
  groups: Record<AttentionSectionKey, readonly unknown[]>,
): AttentionSectionKey | null {
  return SECTION_ORDER.find((key) => groups[key].length > 0) ?? null;
}
