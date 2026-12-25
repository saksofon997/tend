import { createFocusReturn } from "@utils/focusReturn";
import { useEffect, useMemo, useRef } from "react";
import { AccessibilityInfo, type View } from "react-native";

export function useFocusReturn() {
  const ref = useRef<View>(null);
  const focusReturn = useMemo(
    () =>
      createFocusReturn(() => {
        if (ref.current) {
          AccessibilityInfo.sendAccessibilityEvent(ref.current, "focus");
        }
      }),
    [],
  );

  useEffect(() => focusReturn.cancel, [focusReturn]);

  return { ref, returnFocus: focusReturn.schedule };
}
