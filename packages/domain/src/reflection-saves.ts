export const REFLECTION_SAVE_DELAY_MS = 600;

export type ReflectionWrite<Result> = (entryDate: string, body: string) => Promise<Result>;

export type ReflectionSaveState =
  | { status: "pending" | "saving" | "saved" }
  | { status: "error"; error: unknown };

/**
 * Allows one write per date at a time, because the server keeps whichever arrives last.
 * Bodies written while one is in flight collapse into a single follow-up write of the newest.
 * Share one writer across screens so a remounted editor still queues behind earlier writes.
 */
export function createReflectionWriter<Result>(
  write: ReflectionWrite<Result>,
): ReflectionWrite<Result> {
  const active = new Map<string, Promise<Result>>();
  const waiting = new Map<string, { body: string; result: Promise<Result> }>();

  function start(entryDate: string, body: string): Promise<Result> {
    const result = write(entryDate, body).finally(() => {
      active.delete(entryDate);
    });
    active.set(entryDate, result);
    return result;
  }

  return (entryDate, body) => {
    const queued = waiting.get(entryDate);
    if (queued) {
      queued.body = body;
      return queued.result;
    }

    const current = active.get(entryDate);
    if (!current) {
      return start(entryDate, body);
    }

    const next = { body, result: current };
    const startNext = () => {
      waiting.delete(entryDate);
      return start(entryDate, next.body);
    };
    next.result = current.then(startNext, startNext);
    waiting.set(entryDate, next);
    return next.result;
  };
}

export function createReflectionAutosave<Result>({
  write,
  onSaved,
  onStateChange,
  delayMs = REFLECTION_SAVE_DELAY_MS,
}: {
  write: ReflectionWrite<Result>;
  onSaved: (entryDate: string, result: Result) => void;
  onStateChange: (entryDate: string, state: ReflectionSaveState) => void;
  delayMs?: number;
}) {
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const revisions = new Map<string, number>();

  function cancel(entryDate: string) {
    const timer = timers.get(entryDate);
    if (timer !== undefined) {
      clearTimeout(timer);
      timers.delete(entryDate);
    }
  }

  async function save(entryDate: string, body: string, revision: number) {
    const isNewest = () => revisions.get(entryDate) === revision;

    onStateChange(entryDate, { status: "saving" });
    try {
      const result = await write(entryDate, body);
      onSaved(entryDate, result);
      if (isNewest()) {
        onStateChange(entryDate, { status: "saved" });
      }
    } catch (error) {
      if (isNewest()) {
        onStateChange(entryDate, { status: "error", error });
      }
    }
  }

  return {
    edit(entryDate: string, body: string) {
      const revision = (revisions.get(entryDate) ?? 0) + 1;
      revisions.set(entryDate, revision);
      cancel(entryDate);
      onStateChange(entryDate, { status: "pending" });
      timers.set(
        entryDate,
        setTimeout(() => {
          timers.delete(entryDate);
          void save(entryDate, body, revision);
        }, delayMs),
      );
    },
    cancelScheduled() {
      for (const entryDate of [...timers.keys()]) {
        cancel(entryDate);
      }
    },
  };
}
