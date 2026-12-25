export function revealOffset(
  target: { x: number; width: number },
  viewportWidth: number,
  offset: number,
  margin: number,
): number {
  const start = target.x - margin;
  const end = target.x + target.width + margin - viewportWidth;
  return Math.max(0, Math.min(start, Math.max(offset, end)));
}
