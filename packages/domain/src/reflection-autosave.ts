export const REFLECTION_AUTOSAVE_DELAY_MS = 600;

export type ReflectionSaveState = "idle" | "saving" | "saved" | "error";

export interface ReflectionAutosaveSnapshot {
  bodies: Readonly<Record<string, string>>;
  saveState: ReflectionSaveState;
  error: unknown;
}

export type SaveReflectionBody = (entryDate: string, body: string) => Promise<unknown>;

interface Leaf {
  body: string;
  revision: number;
  sentRevision: number;
  savedRevision: number;
  inFlight: number;
  overlapped: boolean;
  queued: boolean;
  failure: { error: unknown } | null;
  timer: ReturnType<typeof setTimeout> | undefined;
}

const EMPTY_SNAPSHOT: ReflectionAutosaveSnapshot = { bodies: {}, saveState: "idle", error: null };

/**
 * Holds one person's reflection edits outside the screen that shows them, so leaving the screen
 * neither cancels a pending save nor loses a draft whose save failed.
 */
export class ReflectionAutosave {
  private readonly leaves = new Map<string, Leaf>();
  private readonly listeners = new Set<() => void>();
  private settleWaiters: Array<() => void> = [];
  private snapshot = EMPTY_SNAPSHOT;
  private showSaved = false;
  private revision = 0;

  constructor(
    private readonly save: SaveReflectionBody,
    private readonly delayMs = REFLECTION_AUTOSAVE_DELAY_MS,
  ) {}

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  readonly getSnapshot = () => this.snapshot;

  get hasEdits() {
    return this.leaves.size > 0;
  }

  edit(entryDate: string, body: string) {
    const leaf = this.leaves.get(entryDate) ?? {
      body,
      revision: 0,
      sentRevision: 0,
      savedRevision: 0,
      inFlight: 0,
      overlapped: false,
      queued: false,
      failure: null,
      timer: undefined,
    };
    this.leaves.set(entryDate, leaf);
    leaf.body = body;
    leaf.revision = ++this.revision;
    leaf.failure = null;
    this.showSaved = false;
    cancelTimer(leaf);
    leaf.timer = setTimeout(() => this.request(entryDate, leaf, false), this.delayMs);
    this.publish();
  }

  /** Starts every unsaved edit now, including ones whose last save failed. */
  flush() {
    this.requestUnsaved(false);
  }

  /**
   * Like `flush`, but does not wait behind a save already in flight: once the app or page is
   * hidden there may be no later chance to send the newest text.
   */
  flushBeforeSuspend() {
    this.requestUnsaved(true);
  }

  /** Call when the reflections screen opens: drops a stale "saved" note and retries failures. */
  resume() {
    this.showSaved = false;
    this.publish();
    this.flush();
  }

  settled(): Promise<void> {
    if (!this.isSaving()) {
      return Promise.resolve();
    }
    return new Promise((resolve) => this.settleWaiters.push(resolve));
  }

  /** Lists entries once saves have settled, then lets the list replace edits it already includes. */
  async reload<T extends { entryDate: string; body: string }>(
    listEntries: () => Promise<T[]>,
  ): Promise<T[]> {
    await this.settled();
    const listedFrom = this.revision;
    const alreadySaved = [...this.leaves].filter(([, leaf]) => isSaved(leaf));
    const entries = await listEntries();
    const listedBodies = new Map(entries.map((entry) => [entry.entryDate, entry.body]));
    for (const [entryDate, leaf] of alreadySaved) {
      if (leaf.revision <= listedFrom) {
        leaf.body = listedBodies.get(entryDate) ?? "";
      }
    }
    this.publish();
    return entries;
  }

  private requestUnsaved(suspending: boolean) {
    for (const [entryDate, leaf] of this.leaves) {
      if (!isSaved(leaf)) {
        this.request(entryDate, leaf, suspending);
      }
    }
  }

  private request(entryDate: string, leaf: Leaf, suspending: boolean) {
    cancelTimer(leaf);
    if (leaf.inFlight > 0) {
      if (leaf.sentRevision === leaf.revision) {
        return;
      }
      if (!suspending) {
        leaf.queued = true;
        return;
      }
      leaf.overlapped = true;
    }
    void this.send(entryDate, leaf);
  }

  private async send(entryDate: string, leaf: Leaf) {
    const { body, revision } = leaf;
    leaf.sentRevision = revision;
    leaf.queued = false;
    leaf.failure = null;
    leaf.inFlight += 1;
    this.publish();

    try {
      await this.save(entryDate, body);
      leaf.savedRevision = Math.max(leaf.savedRevision, revision);
      this.showSaved = true;
    } catch (error) {
      if (leaf.revision === revision) {
        leaf.failure = { error };
      }
    }

    leaf.inFlight -= 1;
    if (leaf.inFlight === 0 && (leaf.overlapped || leaf.queued)) {
      if (leaf.overlapped) {
        // Overlapping saves can land in either order, so neither proves what the server kept.
        leaf.overlapped = false;
        leaf.savedRevision = 0;
      }
      cancelTimer(leaf);
      void this.send(entryDate, leaf);
      return;
    }
    this.publish();
    this.resolveSettled();
  }

  private isSaving() {
    return [...this.leaves.values()].some((leaf) => leaf.inFlight > 0);
  }

  private resolveSettled() {
    if (this.isSaving()) {
      return;
    }
    const waiters = this.settleWaiters;
    this.settleWaiters = [];
    for (const resolve of waiters) {
      resolve();
    }
  }

  private publish() {
    const leaves = [...this.leaves.values()];
    const failure = leaves.find((leaf) => leaf.failure)?.failure ?? null;
    const saved = this.showSaved && leaves.every(isSaved);
    this.snapshot = {
      bodies: Object.fromEntries([...this.leaves].map(([date, leaf]) => [date, leaf.body])),
      saveState: this.isSaving() ? "saving" : failure ? "error" : saved ? "saved" : "idle",
      error: failure?.error ?? null,
    };
    for (const listener of this.listeners) {
      listener();
    }
  }
}

function cancelTimer(leaf: Leaf) {
  if (leaf.timer !== undefined) {
    clearTimeout(leaf.timer);
    leaf.timer = undefined;
  }
}

function isSaved(leaf: Leaf) {
  return leaf.savedRevision === leaf.revision && leaf.inFlight === 0;
}

/** Sent with reflection requests so the server refuses them if someone else has since signed in. */
export const EXPECTED_USER_HEADER = "X-Tend-User-Id";

/** Keeps each person's edits apart when several people sign in on one device. */
export class ReflectionAutosaves {
  private readonly byUser = new Map<string, ReflectionAutosave>();

  private current: ReflectionAutosave | null = null;

  /** Opens this person's edits and makes them the ones `flushForSignOut` saves. */
  open(userId: string, save: SaveReflectionBody): ReflectionAutosave {
    const autosave = this.byUser.get(userId) ?? new ReflectionAutosave(save);
    this.byUser.set(userId, autosave);
    this.current = autosave;
    return autosave;
  }

  /**
   * Await before ending a session: saves need the session that wrote them. Afterwards nobody is
   * current, so the next person signing out does not send drafts this one left behind.
   */
  async flushForSignOut() {
    const autosave = this.current;
    this.current = null;
    autosave?.flush();
    await autosave?.settled();
  }
}
