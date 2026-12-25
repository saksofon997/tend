import { storage } from "@utils/storage";
import { useCallback, useEffect, useState } from "react";

const LEARNED_KEY = "tend.swipeLearned";

/** Visible until the first successful swipe on this phone. */
export function useSwipeHint(initiallyVisible = false) {
  const [visible, setVisible] = useState(initiallyVisible);

  useEffect(() => {
    let mounted = true;
    storage.getString(LEARNED_KEY).then((learned) => {
      if (mounted) {
        setVisible(learned === null);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const markLearned = useCallback(() => {
    setVisible(false);
    void storage.setString(LEARNED_KEY, "1");
  }, []);

  return { visible, markLearned };
}
