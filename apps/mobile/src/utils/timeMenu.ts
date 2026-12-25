const MENU_MAX_HEIGHT = 220;
const MENU_MIN_WIDTH = 112;
const EDGE_GAP = 8;
const TRIGGER_GAP = 4;

type Rect = { x: number; y: number; width: number; height: number };
type Insets = { top: number; bottom: number; left: number; right: number };

export function timeMenuPosition(
  trigger: Rect,
  window: { width: number; height: number },
  insets: Insets,
  fontScale: number,
) {
  const minX = insets.left + EDGE_GAP;
  const maxX = window.width - insets.right - EDGE_GAP;
  const width = Math.min(maxX - minX, Math.max(trigger.width, MENU_MIN_WIDTH * fontScale));
  const left = Math.min(Math.max(trigger.x, minX), maxX - width);

  const belowTop = trigger.y + trigger.height + TRIGGER_GAP;
  const spaceBelow = window.height - insets.bottom - EDGE_GAP - belowTop;
  const spaceAbove = trigger.y - TRIGGER_GAP - insets.top - EDGE_GAP;
  const preferredHeight = MENU_MAX_HEIGHT * Math.max(1, fontScale);

  if (spaceBelow >= preferredHeight || spaceBelow >= spaceAbove) {
    return { top: belowTop, left, width, maxHeight: Math.min(preferredHeight, spaceBelow) };
  }

  const maxHeight = Math.min(preferredHeight, spaceAbove);
  return { bottom: window.height - trigger.y + TRIGGER_GAP, left, width, maxHeight };
}

/** Android clamps the far end of the list itself, but not a negative offset on every version. */
export function centeredScrollOffset(row: { y: number; height: number }, viewportHeight: number) {
  return Math.max(0, row.y - (viewportHeight - row.height) / 2);
}
