/** Newsreader typographic ascender ÷ unitsPerEm (1470 / 2000). */
export const NEWSREADER_ASCENDER_RATIO = 1470 / 2000;

export const PAPER_FONT_SIZE = 18;
export const PAPER_LINE_HEIGHT = 28;

/** Text and rules share one linear scale; Android's own font scaling is non-linear. */
export function paperMetrics(fontScale: number) {
  return {
    fontSize: PAPER_FONT_SIZE * fontScale,
    lineHeight: PAPER_LINE_HEIGHT * fontScale,
  };
}

/** Distance from the top of the writing area to the rule for a line. */
export function paperRuleOffset(lineIndex: number, fontScale = 1) {
  const halfLeading = (PAPER_LINE_HEIGHT - PAPER_FONT_SIZE) / 2;
  const baseline = halfLeading + NEWSREADER_ASCENDER_RATIO * PAPER_FONT_SIZE;
  return (baseline + lineIndex * PAPER_LINE_HEIGHT) * fontScale;
}

/** Enough rules to cover the visible page and any writing that has scrolled. */
export function paperLineCount(contentHeight: number, viewportHeight: number, fontScale = 1) {
  const lineHeight = PAPER_LINE_HEIGHT * fontScale;
  const span = Math.max(contentHeight, viewportHeight, lineHeight);
  return Math.ceil(span / lineHeight);
}
