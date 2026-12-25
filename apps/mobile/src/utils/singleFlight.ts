/** Calls that arrive while one is running for the same key share its result instead of starting another. */
export function createSingleFlight<T>() {
  const running = new Map<string, Promise<T>>();

  return (key: string, action: () => Promise<T>): Promise<T> => {
    const current = running.get(key);
    if (current) {
      return current;
    }

    const next = action().finally(() => running.delete(key));
    running.set(key, next);
    return next;
  };
}
