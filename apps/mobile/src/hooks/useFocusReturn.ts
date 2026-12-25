import { useCallback, useEffect, useRef } from "react";
import { AccessibilityInfo, type View } from "react-native";

// TalkBack restores its own focus as the dialog closes and ignores "focus"; a late hover wins.
export const FOCUS_RETURN_DELAY_MS = 500;

export function useFocusReturn() {
  const ref = useRef<View>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(0);

  const cancelFocusReturn = useCallback(() => clearTimeout(timer.current), []);
  const returnFocus = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (ref.current) {
        AccessibilityInfo.sendAccessibilityEvent(ref.current, "viewHoverEnter");
      }
    }, FOCUS_RETURN_DELAY_MS);
  }, []);

  useEffect(() => cancelFocusReturn, [cancelFocusReturn]);

  return { ref, returnFocus, cancelFocusReturn };
}
