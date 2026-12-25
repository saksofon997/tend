export const AUTO_ADVANCE_MS = 8_000;

export interface CarouselState {
  index: number;
  visitorTookOver: boolean;
}

export type CarouselAction =
  | { type: "interact" }
  | { type: "autoAdvance"; count: number }
  | { type: "goTo"; index: number; count: number };

export const INITIAL_CAROUSEL_STATE: CarouselState = { index: 0, visitorTookOver: false };

export function clampSlideIndex(index: number, count: number): number {
  return Math.min(count - 1, Math.max(0, index));
}

export function carouselReducer(state: CarouselState, action: CarouselAction): CarouselState {
  switch (action.type) {
    case "interact":
      return state.visitorTookOver ? state : { ...state, visitorTookOver: true };
    case "autoAdvance":
      return state.visitorTookOver ? state : { ...state, index: (state.index + 1) % action.count };
    case "goTo":
      return { index: clampSlideIndex(action.index, action.count), visitorTookOver: true };
  }
}

/** `null` means the accessibility setting has not been read yet, so nothing may move. */
export function shouldAutoAdvance({
  visitorTookOver,
  reduceMotion,
  screenReader,
}: {
  visitorTookOver: boolean;
  reduceMotion: boolean | null;
  screenReader: boolean | null;
}): boolean {
  return !visitorTookOver && reduceMotion === false && screenReader === false;
}

export function accessibilityActionStep(actionName: string): -1 | 0 | 1 {
  if (actionName === "increment") {
    return 1;
  }

  return actionName === "decrement" ? -1 : 0;
}

/** Larger text gets a smaller illustration, so the caption starts higher up. */
export function slideImageHeight({
  imageWidth,
  windowHeight,
  fontScale,
}: {
  imageWidth: number;
  windowHeight: number;
  fontScale: number;
}): number {
  const shareOfWindow = (windowHeight * 0.38) / Math.max(1, fontScale);

  return Math.round(Math.min(imageWidth * 0.75, Math.max(120, shareOfWindow)));
}
