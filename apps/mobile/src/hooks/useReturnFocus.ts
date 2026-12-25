import { useCallback, useEffect, useRef } from "react";
import { AccessibilityInfo, type View } from "react-native";

/** Android moves focus itself while the modal window leaves, so ours has to come after. */
const AFTER_MODAL_EXIT_MS = 350;

/** Puts screen reader focus back on the card that opened the modal. */
export function useReturnFocus(openId: string | null) {
  const nodes = useRef(new Map<string, View>());
  const originId = useRef<string | null>(null);

  const register = useCallback((id: string, node: View | null) => {
    if (node) {
      nodes.current.set(id, node);
    } else {
      nodes.current.delete(id);
    }
  }, []);

  useEffect(() => {
    if (openId) {
      originId.current = openId;
      return;
    }

    const id = originId.current;
    if (!id) {
      return;
    }

    const timer = setTimeout(() => {
      originId.current = null;
      const node = nodes.current.get(id);
      if (node) {
        AccessibilityInfo.sendAccessibilityEvent(node, "focus");
      }
    }, AFTER_MODAL_EXIT_MS);

    return () => clearTimeout(timer);
  }, [openId]);

  return register;
}
