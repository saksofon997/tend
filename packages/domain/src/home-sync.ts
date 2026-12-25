import { calendarDateString } from "./time";

export const HOME_DAY_CHECK_MS = 60 * 1000;

/**
 * Keeps a loaded snapshot from overwriting newer state: only the latest request applies, and
 * nothing loaded before or during a mutation (tend, undo) applies at all.
 */
export function createHomeSync<Snapshot>({
  load,
  apply,
  fail,
}: {
  load: () => Promise<Snapshot>;
  apply: (snapshot: Snapshot) => void;
  fail?: (error: unknown) => void;
}) {
  let latestRequest = 0;
  let pendingMutations = 0;

  async function revalidate(): Promise<void> {
    if (pendingMutations > 0) {
      return;
    }

    const request = ++latestRequest;
    try {
      const snapshot = await load();
      if (request === latestRequest) {
        apply(snapshot);
      }
    } catch (error) {
      if (request === latestRequest) {
        fail?.(error);
      }
    }
  }

  async function mutate<Result>(run: () => Promise<Result>): Promise<Result> {
    pendingMutations += 1;
    latestRequest += 1;
    try {
      return await run();
    } finally {
      pendingMutations -= 1;
      void revalidate();
    }
  }

  return { revalidate, mutate };
}

/** Due once the account's calendar day changes, or `pollMs` after the last due check. */
export function createHomeSchedule(pollMs: number, startedAt = new Date()) {
  let lastDueAt = startedAt;

  return function isDue(timeZone: string | undefined, now = new Date()): boolean {
    const dayChanged =
      calendarDateString(now, timeZone) !== calendarDateString(lastDueAt, timeZone);

    if (!dayChanged && now.getTime() - lastDueAt.getTime() < pollMs) {
      return false;
    }

    lastDueAt = now;
    return true;
  };
}
