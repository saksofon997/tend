export function createItemListSync<T>(fetchList: () => Promise<T>) {
  let latestLoad = 0;
  let settledWrites = 0;

  return {
    /** Resolves to null when a newer load has taken over. */
    async load(): Promise<T | null> {
      const id = ++latestLoad;

      for (;;) {
        const writesBefore = settledWrites;
        try {
          const list = await fetchList();
          if (id !== latestLoad) {
            return null;
          }
          if (writesBefore === settledWrites) {
            return list;
          }
        } catch (error) {
          if (id !== latestLoad) {
            return null;
          }
          throw error;
        }
      }
    },

    async write<R>(action: () => Promise<R>): Promise<R> {
      try {
        return await action();
      } finally {
        // A failed request may still have reached the server.
        settledWrites += 1;
      }
    },
  };
}
