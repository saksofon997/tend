export const SWIPE_COMMIT_PX = 96;
const SWIPE_START_PX = 10;

/** Sideways enough to be a swipe rather than a scroll. */
export function isSwipe(dx: number, dy: number): boolean {
  return Math.abs(dx) > SWIPE_START_PX && Math.abs(dx) > Math.abs(dy) * 1.5;
}

export function commitsSwipe(dx: number): boolean {
  return Math.abs(dx) >= SWIPE_COMMIT_PX;
}
