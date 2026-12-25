/** `rest` is the state the view last came to rest in, or null while it is between the two. */
export function revealState(shown: boolean, animate: boolean, rest: boolean | null) {
  return {
    moving: animate && rest !== shown,
    mounted: shown || (animate && rest !== false),
    accessibilityElementsHidden: !shown,
    importantForAccessibility: shown ? ("auto" as const) : ("no-hide-descendants" as const),
    pointerEvents: shown ? ("auto" as const) : ("none" as const),
  };
}
