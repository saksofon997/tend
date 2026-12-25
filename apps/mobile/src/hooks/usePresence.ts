import { advancePresence, createPresence, settlePresence } from "@utils/presence";
import { useCallback, useState } from "react";

export function usePresence<T extends { id: string }>(
  values: T[],
  motionKey: string | null,
  options: { reduceMotion: boolean; rowsVisible: boolean },
) {
  const [presence, setPresence] = useState(() => createPresence(values, motionKey));
  let current = presence;

  if (presence.values !== values || presence.motionKey !== motionKey) {
    current = advancePresence(presence, values, motionKey, options);
    setPresence(current);
  }

  const settle = useCallback((id: string) => {
    setPresence((latest) => settlePresence(latest, id));
  }, []);

  return { entries: current.entries, eased: current.eased && !options.reduceMotion, settle };
}
