import type { ItemResponse } from "@/lib/items/serialize";
import { type TendItemType, type TendStatus, compareForHome } from "@tend/domain";

export interface AttentionListItem {
  id: string;
  name: string;
  type: TendItemType;
  status: TendStatus;
  lastTendedAt: string | null;
  rhythmDays: number;
  lifeArea: ItemResponse["lifeArea"];
  sharedWith: ItemResponse["sharedWith"];
  daysSinceLastTended: number | null;
}

export interface AttentionGroups {
  needsAttention: AttentionListItem[];
  gettingStale: AttentionListItem[];
  lookingGood: AttentionListItem[];
}

export function toAttentionListItem(item: ItemResponse): AttentionListItem {
  return {
    id: item.id,
    name: item.name,
    type: item.type,
    status: item.status,
    lastTendedAt: item.lastTendedAt,
    rhythmDays: item.rhythmDays,
    lifeArea: item.lifeArea,
    sharedWith: item.sharedWith,
    daysSinceLastTended: item.daysSinceLastTended,
  };
}

export function buildAttentionGroups(items: ItemResponse[]): AttentionGroups {
  const active = items.filter((item) => !item.archivedAt);
  const sorted = active.map(toAttentionListItem).sort(compareForHome);

  return {
    needsAttention: sorted.filter((item) => item.status === "needs_attention"),
    gettingStale: sorted.filter((item) => item.status === "getting_stale"),
    lookingGood: sorted.filter((item) => item.status === "fresh"),
  };
}

export function hasItemsNeedingAttention(groups: AttentionGroups): boolean {
  return groups.needsAttention.length > 0 || groups.gettingStale.length > 0;
}

export function shouldShowAllFreshBanner(groups: AttentionGroups): boolean {
  return !hasItemsNeedingAttention(groups) && groups.lookingGood.length > 0;
}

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
