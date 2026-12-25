import { describe, expect, it } from "bun:test";
import { createHomeSchedule, createHomeSync } from "../src/home-sync";

const POLL_MS = 5 * 60 * 1000;

function deferredLoads() {
  const pending: Array<PromiseWithResolvers<string>> = [];
  const applied: string[] = [];
  const failed: unknown[] = [];
  const sync = createHomeSync<string>({
    load: () => {
      const request = Promise.withResolvers<string>();
      pending.push(request);
      return request.promise;
    },
    apply: (snapshot) => applied.push(snapshot),
    fail: (error) => failed.push(error),
  });

  return { sync, pending, applied, failed };
}

describe("createHomeSync", () => {
  it("applies a tend made on another device when Home revalidates", async () => {
    const { sync, pending, applied } = deferredLoads();

    const request = sync.revalidate();
    pending[0].resolve("tended elsewhere");
    await request;

    expect(applied).toEqual(["tended elsewhere"]);
  });

  it("keeps the newest snapshot when an older request resolves last", async () => {
    const { sync, pending, applied } = deferredLoads();

    const older = sync.revalidate();
    const newer = sync.revalidate();
    pending[1].resolve("newer");
    pending[0].resolve("older");
    await Promise.all([older, newer]);

    expect(applied).toEqual(["newer"]);
  });

  it.each(["tend", "undo"])(
    "drops a snapshot requested before a %s, then reloads",
    async (result) => {
      const { sync, pending, applied } = deferredLoads();
      const beforeMutation = sync.revalidate();

      await sync.mutate(async () => result);
      pending[0].resolve("before mutation");
      pending[1].resolve("after mutation");
      await beforeMutation;
      await Bun.sleep(0);

      expect(applied).toEqual(["after mutation"]);
    },
  );

  it("waits for every mutation to finish before reloading", async () => {
    const { sync, pending } = deferredLoads();
    const slow = Promise.withResolvers<void>();
    const first = sync.mutate(() => slow.promise);

    await sync.mutate(async () => {});
    await sync.revalidate();
    expect(pending).toHaveLength(0);

    slow.resolve();
    await first;
    expect(pending).toHaveLength(1);
  });

  it("reloads after a failed mutation", async () => {
    const { sync, pending } = deferredLoads();

    const mutation = sync.mutate(async () => {
      throw new Error("offline");
    });

    expect(mutation).rejects.toThrow("offline");
    await mutation.catch(() => {});
    expect(pending).toHaveLength(1);
  });

  it("reports only the failure of the latest request", async () => {
    const { sync, pending, failed } = deferredLoads();

    const older = sync.revalidate();
    const newer = sync.revalidate();
    pending[0].reject("older");
    pending[1].reject("newer");
    await Promise.all([older, newer]);

    expect(failed).toEqual(["newer"]);
  });
});

describe("createHomeSchedule", () => {
  it("is due just after midnight in the account timezone", () => {
    // 23:59:30 and 00:00:30 in Belgrade, both on the same UTC day.
    const isDue = createHomeSchedule(POLL_MS, new Date("2026-03-10T22:59:30Z"));

    expect(isDue("Europe/Belgrade", new Date("2026-03-10T22:59:50Z"))).toBe(false);
    expect(isDue("Europe/Belgrade", new Date("2026-03-10T23:00:30Z"))).toBe(true);
    expect(isDue("Europe/Belgrade", new Date("2026-03-10T23:01:30Z"))).toBe(false);
  });

  it("is due once the poll interval has passed", () => {
    const isDue = createHomeSchedule(POLL_MS, new Date("2026-03-10T10:00:00Z"));

    expect(isDue("UTC", new Date("2026-03-10T10:04:00Z"))).toBe(false);
    expect(isDue("UTC", new Date("2026-03-10T10:05:00Z"))).toBe(true);
    expect(isDue("UTC", new Date("2026-03-10T10:06:00Z"))).toBe(false);
  });
});
