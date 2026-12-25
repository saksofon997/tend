import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/** `null` until the system has answered: only animate on an explicit `false`. */
export function useReduceMotion() {
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    let changed = false;
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", (enabled) => {
      changed = true;
      setReduceMotion(enabled);
    });
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      // A change event that beat this query is the newer value.
      if (mounted && !changed) {
        setReduceMotion(enabled);
      }
    });
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return reduceMotion;
}
