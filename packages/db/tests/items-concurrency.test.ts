import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq, sql } from "drizzle-orm";
import {
  type Database,
  createDb,
  createItemForUser,
  createUserRecord,
  deleteEventForUser,
  deleteUserByEmail,
  getEventsForItem,
  getItemForUser,
  isDatabaseAvailable,
  tendItemForUser,
  tendItems,
  updateEventForUser,
  updateItemForUser,
} from "../src/index";

const available = await isDatabaseAvailable();
if (!available) {
  console.warn("Skipping item concurrency tests: database not available");
}

const day = (dayOfMonth: number) => new Date(Date.UTC(2026, 5, dayOfMonth, 12));

async function backendPid(database: Database): Promise<number> {
  const [row] = await database.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`);
  if (!row) {
    throw new Error("Expected a backend pid");
  }
  return row.pid;
}

describe.skipIf(!available)("lastTendedAt under concurrent history changes", () => {
  const ownerEmail = `concurrency-owner-${crypto.randomUUID()}@example.com`;
  const partnerEmail = `concurrency-partner-${crypto.randomUUID()}@example.com`;
  // A transaction pooler could switch backends between statements, which breaks waiting on a pid.
  const connect = () =>
    createDb(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "");

  // Each client holds one connection, so concurrent transactions need separate clients.
  let gate: Database;
  let observer: Database;
  let first: Database;
  let second: Database;
  let ownerId: string;
  let partnerId: string;

  beforeAll(async () => {
    [gate, observer, first, second] = [connect(), connect(), connect(), connect()];
    const createUser = (email: string) =>
      createUserRecord(observer, { email, displayName: "Tester", passwordHash: "unused" });
    ownerId = (await createUser(ownerEmail)).id;
    partnerId = (await createUser(partnerEmail)).id;
  });

  afterAll(async () => {
    await deleteUserByEmail(observer, ownerEmail);
    await deleteUserByEmail(observer, partnerEmail);
    await Promise.all([gate, observer, first, second].map((database) => database.$client.end()));
  });

  async function createSharedItem(...tendedDays: [number, ...number[]]) {
    const [firstDay, ...laterDays] = tendedDays;
    const item = await createItemForUser(observer, ownerId, {
      name: "Water plants",
      type: "want",
      rhythmDays: 7,
      lastTendedAt: day(firstDay),
      status: "fresh",
      sharedWithUserId: partnerId,
    });
    for (const laterDay of laterDays) {
      await tendItemForUser(observer, ownerId, item.id, day(laterDay), "fresh");
    }
    return item.id;
  }

  async function eventIdOn(itemId: string, dayOfMonth: number): Promise<string> {
    const events = await getEventsForItem(observer, ownerId, itemId);
    const event = events.find(({ tendedAt }) => tendedAt.getTime() === day(dayOfMonth).getTime());
    if (!event) {
      throw new Error(`Expected an event on day ${dayOfMonth}`);
    }
    return event.id;
  }

  async function waitUntilBlocked(pid: number): Promise<void> {
    const deadline = Date.now() + 3000;
    while (Date.now() < deadline) {
      const [row] = await observer.execute<{ blocked: boolean }>(
        sql`select cardinality(pg_blocking_pids(${pid}::int)) > 0 as blocked`,
      );
      if (row?.blocked) {
        return;
      }
      await Bun.sleep(10);
    }
    throw new Error(`Backend ${pid} never waited for the item`);
  }

  // Holds the item row until both mutations are in flight; Postgres then runs them in queue order.
  async function interleave(
    itemId: string,
    firstMutation: (database: Database) => Promise<unknown>,
    secondMutation: (database: Database) => Promise<unknown>,
  ): Promise<void> {
    const firstPid = await backendPid(first);
    const secondPid = await backendPid(second);

    const pending = await gate.transaction(async (tx) => {
      await tx.select().from(tendItems).where(eq(tendItems.id, itemId)).for("update");
      const firstResult = firstMutation(first);
      await waitUntilBlocked(firstPid);
      const secondResult = secondMutation(second);
      await waitUntilBlocked(secondPid);
      return { settled: Promise.all([firstResult, secondResult]) };
    });

    for (const result of await pending.settled) {
      expect(result).not.toBeNull();
    }
  }

  async function expectHistory(itemId: string, ...newestFirst: number[]) {
    const events = await getEventsForItem(observer, ownerId, itemId);
    expect(events.map(({ tendedAt }) => tendedAt)).toEqual(newestFirst.map(day));
    const item = await getItemForUser(observer, ownerId, itemId);
    expect(item?.lastTendedAt).toEqual(events[0]?.tendedAt ?? null);
  }

  it("keeps the later tend when the earlier one commits last", async () => {
    const itemId = await createSharedItem(1);

    await interleave(
      itemId,
      (database) => tendItemForUser(database, ownerId, itemId, day(10), "fresh"),
      (database) => tendItemForUser(database, partnerId, itemId, day(5), "fresh"),
    );

    await expectHistory(itemId, 10, 5, 1);
  });

  it("reflects both corrections when two events are edited", async () => {
    const itemId = await createSharedItem(1, 10);
    const oldest = await eventIdOn(itemId, 1);
    const latest = await eventIdOn(itemId, 10);

    await interleave(
      itemId,
      (database) => updateEventForUser(database, ownerId, latest, day(3)),
      (database) => updateEventForUser(database, partnerId, oldest, day(5)),
    );

    await expectHistory(itemId, 5, 3);
  });

  it("drops a removed latest event while a backdated tend is added", async () => {
    const itemId = await createSharedItem(1, 10);
    const latest = await eventIdOn(itemId, 10);

    await interleave(
      itemId,
      (database) => deleteEventForUser(database, ownerId, latest),
      (database) => tendItemForUser(database, partnerId, itemId, day(5), "fresh"),
    );

    await expectHistory(itemId, 5, 1);
  });

  it("clears the date when the last two events are removed together", async () => {
    const itemId = await createSharedItem(1, 10);
    const oldest = await eventIdOn(itemId, 1);
    const latest = await eventIdOn(itemId, 10);

    await interleave(
      itemId,
      (database) => deleteEventForUser(database, ownerId, latest),
      (database) => deleteEventForUser(database, partnerId, oldest),
    );

    await expectHistory(itemId);
  });

  it("reflects an item date correction made while a backdated tend is added", async () => {
    const itemId = await createSharedItem(1, 10);

    await interleave(
      itemId,
      (database) => updateItemForUser(database, ownerId, itemId, { lastTendedAt: day(3) }),
      (database) => tendItemForUser(database, partnerId, itemId, day(5), "fresh"),
    );

    await expectHistory(itemId, 5, 3, 1);
  });

  const partnerMutations: Record<
    string,
    (database: Database, itemId: string, eventId: string) => Promise<unknown>
  > = {
    "adding a tend": (database, itemId) =>
      tendItemForUser(database, partnerId, itemId, day(12), "fresh"),
    "correcting an event": (database, _itemId, eventId) =>
      updateEventForUser(database, partnerId, eventId, day(5)),
    "removing an event": (database, _itemId, eventId) =>
      deleteEventForUser(database, partnerId, eventId),
    "correcting the item date": (database, itemId) =>
      updateItemForUser(database, partnerId, itemId, { lastTendedAt: day(5) }),
  };

  for (const [name, mutate] of Object.entries(partnerMutations)) {
    it(`leaves history alone when sharing ends before ${name} gets the item`, async () => {
      const itemId = await createSharedItem(1, 10);
      const latest = await eventIdOn(itemId, 10);
      const partnerPid = await backendPid(first);

      const pending = await gate.transaction(async (tx) => {
        await tx.update(tendItems).set({ sharedWithUserId: null }).where(eq(tendItems.id, itemId));
        const result = mutate(first, itemId, latest);
        await waitUntilBlocked(partnerPid);
        return { result };
      });

      expect(await pending.result).toBeNull();
      await expectHistory(itemId, 10, 1);
    });
  }
});
