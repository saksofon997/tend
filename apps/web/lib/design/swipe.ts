export const SWIPE_START_PX = 10;
export const SWIPE_COMMIT_PX = 96;
const EDGE_GUARD_PX = 24;

/** Sideways enough to be a swipe rather than a scroll. */
export function isSwipe(dx: number, dy: number): boolean {
  return Math.abs(dx) > SWIPE_START_PX && Math.abs(dx) > Math.abs(dy) * 1.5;
}

/** Browsers use the screen edges for back and forward. */
export function startsAtScreenEdge(x: number, viewportWidth: number): boolean {
  return x < EDGE_GUARD_PX || x > viewportWidth - EDGE_GUARD_PX;
}

/** 0 at rest, 1 when letting go will mark it tended. */
export function swipeProgress(dx: number): number {
  return Math.min(1, Math.abs(dx) / SWIPE_COMMIT_PX);
}
