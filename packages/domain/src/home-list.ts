import { type PriorityInput, attentionPriority } from "./priority";
import { STATUS_RANK } from "./status";
import type { LifeArea, TendStatus } from "./types";

interface HomeListItem extends PriorityInput {
  name: string;
  status: TendStatus;
}

/** Status first, then `attentionPriority`, then the longest wait. */
export function compareForHome(left: HomeListItem, right: HomeListItem): number {
  const leftDays = left.daysSinceLastTended ?? Number.MAX_SAFE_INTEGER;
  const rightDays = right.daysSinceLastTended ?? Number.MAX_SAFE_INTEGER;

  return (
    STATUS_RANK[left.status] - STATUS_RANK[right.status] ||
    attentionPriority(right) - attentionPriority(left) ||
    rightDays - leftDays ||
    left.name.localeCompare(right.name)
  );
}

/** Life areas worth offering as filters: only the ones these items use, in display order. */
export function lifeAreasInUse(
  items: Array<{ lifeArea: LifeArea | null }>,
  displayOrder: readonly LifeArea[],
): LifeArea[] {
  const used = new Set(items.flatMap((item) => (item.lifeArea ? [item.lifeArea] : [])));
  const ordered = displayOrder.filter((area) => used.has(area));
  return [...ordered, ...[...used].filter((area) => !displayOrder.includes(area))];
}
