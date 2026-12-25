export function createDraftSaver(save: (key: string, body: string) => void, delayMs: number) {
  const pending = new Map<string, { body: string; timer: ReturnType<typeof setTimeout> }>();

  function run(key: string) {
    const draft = pending.get(key);
    if (!draft) {
      return;
    }
    clearTimeout(draft.timer);
    pending.delete(key);
    save(key, draft.body);
  }

  return {
    schedule(key: string, body: string) {
      const previous = pending.get(key);
      if (previous) {
        clearTimeout(previous.timer);
      }
      pending.set(key, { body, timer: setTimeout(() => run(key), delayMs) });
    },
    flush() {
      for (const key of [...pending.keys()]) {
        run(key);
      }
    },
  };
}
