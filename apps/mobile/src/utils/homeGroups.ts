import type { LifeArea } from "@tend/domain";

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

export function retainLifeAreaFilter(
  selected: LifeArea | null,
  items: Array<{ lifeArea: LifeArea | null }>,
): LifeArea | null {
  return items.some((item) => item.lifeArea === selected) ? selected : null;
}
