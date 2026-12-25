/**
 * React Native cannot report whether text fits before it is drawn, so these
 * estimate it from the average glyph width of DM Sans and Newsreader.
 */
const GLYPH_WIDTH_EM = 0.58;

export function estimateTextWidth(text: string, fontSize: number, fontScale: number): number {
  return text.length * fontSize * fontScale * GLYPH_WIDTH_EM;
}

function longestWord(text: string): string {
  return text.split(/\s+/).reduce((longest, word) => {
    return word.length > longest.length ? word : longest;
  }, "");
}

export interface FigureText {
  label: string;
  value: string;
  unit?: string;
}

export function statsFitInColumns(
  stats: readonly FigureText[],
  width: number,
  fontScale: number,
): boolean {
  const cellWidth = width / stats.length - 10;

  return stats.every((stat) => {
    const figureWidth =
      estimateTextWidth(stat.value, 30, fontScale) +
      (stat.unit ? estimateTextWidth(` ${stat.unit}`, 14, fontScale) : 0);
    const labelWidth = estimateTextWidth(longestWord(stat.label), 12, fontScale);

    return Math.max(figureWidth, labelWidth) <= cellWidth;
  });
}

export function periodColumns(labels: readonly string[], width: number, fontScale: number) {
  const widest = Math.max(...labels.map((label) => estimateTextWidth(label, 12, fontScale)));
  const fits = (columns: number) => widest <= width / columns - 16;

  if (fits(labels.length)) {
    return labels.length;
  }

  return fits(2) ? 2 : 1;
}

export function weekdaysFitInRow(
  days: readonly { label: string; count: number }[],
  width: number,
  fontScale: number,
): boolean {
  const cellWidth = width / days.length - 4;

  return days.every(
    (day) =>
      estimateTextWidth(day.label, 11, fontScale) <= cellWidth &&
      estimateTextWidth(String(day.count), 14, fontScale) <= cellWidth - 4,
  );
}

export const LARGE_TEXT_SCALE = 1.25;
