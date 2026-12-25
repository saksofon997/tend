export const ADD_BUTTON_SIZE = 54;
export const ADD_BUTTON_RAISE = 20;
export const MIN_TAB_WIDTH = 48;

/**
 * Slot widths that keep the add button in the middle of the row, in label order
 * (two before it, two after). Returns null when the longer side needs more than
 * half the row, so the slots should size to their labels instead.
 */
export function centeredTabWidths(rowWidth: number, labelWidths: number[]) {
  const side = (rowWidth - ADD_BUTTON_SIZE) / 2;
  const mins = labelWidths.map((width) => Math.max(Math.ceil(width), MIN_TAB_WIDTH));
  const widths: number[] = [];

  for (let start = 0; start < mins.length; start += 2) {
    const pair = mins.slice(start, start + 2);
    const spare = side - pair.reduce((sum, width) => sum + width, 0);
    if (spare < 0) {
      return null;
    }
    widths.push(...pair.map((width) => width + spare / pair.length));
  }

  return widths;
}
