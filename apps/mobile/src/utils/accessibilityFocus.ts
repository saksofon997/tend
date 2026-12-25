import { AccessibilityInfo, type HostInstance } from "react-native";

// TalkBack picks its own starting point when a screen's content is replaced and
// overrides a request made before that, so wait until it has settled.
export const ACCESSIBILITY_FOCUS_DELAY_MS = 500;

/** Moves screen-reader focus to a view that has just mounted. Returns a cancel function. */
export function focusAfterContentChange(target: () => HostInstance | null | undefined) {
  const timeoutId = setTimeout(() => {
    const view = target();
    if (view) {
      AccessibilityInfo.sendAccessibilityEvent(view, "focus");
    }
  }, ACCESSIBILITY_FOCUS_DELAY_MS);

  return () => clearTimeout(timeoutId);
}
