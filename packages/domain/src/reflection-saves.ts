export const REFLECTION_SAVE_DELAY_MS = 600;

/** Lets the server drop a write that lands after a newer one from the same writer. */
export interface ReflectionSaveOrder {
  writerId: string;
  revision: number;
}

export interface ReflectionWriter<Result> {
  write: (entryDate: string, body: string) => Promise<Result>;
  /** The newest unconfirmed body for each date. */
  pending: () => Map<string, PendingReflection<Result>>;
  /** Rejects writes that have not been sent. Call when the account they belong to changes. */
  close: () => void;
}

interface PendingReflection<Result> {
  body: string;
  result: Promise<Result>;
}

export type ReflectionSaveState =
  | { status: "pending" | "saving" | "saved" }
  | { status: "error"; error: unknown };

function createWriterId(): string {
  // Hermes has no crypto.randomUUID. The server scopes this to the signed-in user.
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Allows one write per date at a time. Bodies written while one is in flight collapse into a
 * single follow-up write of the newest. Share one writer per account across screens so a
 * remounted editor still queues behind earlier writes.
 */
export function createReflectionWriter<Result>(
  send: (entryDate: string, body: string, order: ReflectionSaveOrder) => Promise<Result>,
): ReflectionWriter<Result> {
  const writerId = createWriterId();
  const active = new Map<string, PendingReflection<Result>>();
  const waiting = new Map<string, PendingReflection<Result>>();
  let revision = 0;
  let closed = false;

  async function start(entryDate: string, body: string): Promise<Result> {
    if (closed) {
      throw new Error("This page belongs to an account that is no longer signed in");
    }
    revision += 1;
    const result = send(entryDate, body, { writerId, revision }).finally(() => {
      active.delete(entryDate);
    });
    active.set(entryDate, { body, result });
    return result;
  }

  return {
    write(entryDate, body) {
      const queued = waiting.get(entryDate);
      if (queued) {
        queued.body = body;
        return queued.result;
      }

      const current = active.get(entryDate);
      if (!current) {
        return start(entryDate, body);
      }

      const next = { body, result: current.result };
      const startNext = () => {
        waiting.delete(entryDate);
        return start(entryDate, next.body);
      };
      next.result = current.result.then(startNext, startNext);
      waiting.set(entryDate, next);
      return next.result;
    },
    pending: () => new Map([...active, ...waiting]),
    close() {
      closed = true;
    },
  };
}

export function createReflectionAutosave<Result>({
  writer,
  onSaved,
  onStateChange,
  delayMs = REFLECTION_SAVE_DELAY_MS,
}: {
  writer: ReflectionWriter<Result>;
  onSaved: (entryDate: string, result: Result) => void;
  onStateChange: (entryDate: string, state: ReflectionSaveState) => void;
  delayMs?: number;
}) {
  const timers = new Map<string, { run: () => void; id: ReturnType<typeof setTimeout> }>();
  const revisions = new Map<string, number>();

  function cancel(entryDate: string) {
    const timer = timers.get(entryDate);
    if (timer !== undefined) {
      clearTimeout(timer.id);
      timers.delete(entryDate);
    }
  }

  function nextRevision(entryDate: string): number {
    const revision = (revisions.get(entryDate) ?? 0) + 1;
    revisions.set(entryDate, revision);
    return revision;
  }

  async function track(entryDate: string, pendingResult: Promise<Result>, revision: number) {
    const isNewest = () => revisions.get(entryDate) === revision;

    onStateChange(entryDate, { status: "saving" });
    try {
      const result = await pendingResult;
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
      const revision = nextRevision(entryDate);
      cancel(entryDate);
      onStateChange(entryDate, { status: "pending" });
      const run = () => {
        cancel(entryDate);
        void track(entryDate, writer.write(entryDate, body), revision);
      };
      timers.set(entryDate, { run, id: setTimeout(run, delayMs) });
    },
    /** Follows writes left by an earlier editor and returns their drafts. */
    resume(): Record<string, string> {
      const drafts: Record<string, string> = {};
      for (const [entryDate, { body, result }] of writer.pending()) {
        drafts[entryDate] = body;
        void track(entryDate, result, nextRevision(entryDate));
      }
      return drafts;
    },
    /** Sends what is still waiting for the delay, for an editor that is closing. */
    flush() {
      for (const { run } of [...timers.values()]) {
        run();
      }
    },
    cancelScheduled() {
      for (const entryDate of [...timers.keys()]) {
        cancel(entryDate);
      }
    },
  };
}
