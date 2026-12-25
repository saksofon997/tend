import { describe, expect, it } from "bun:test";
import { sql } from "drizzle-orm";
import {
  type Database,
  createDb,
  createItemForUser,
  createUserRecord,
  deleteEventForUser,
  deleteItemEventsOnDayForUser,
  deleteUserByEmail,
  getEventsForItem,
  getItemForUser,
  isDatabaseAvailable,
  tendItemForUser,
  updateEventForUser,
} from "../src";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

const REMOVED = new Date("2026-05-02T10:00:00.000Z");
const isRemovedDay = (tendedAt: Date) => tendedAt.toISOString().startsWith("2026-05-02");

/** Two connections, because one cannot wait on its own locks. */
async function withTwoConnections(
  run: (setup: {
    removing: Database;
    competing: Database;
    userId: string;
    itemId: string;
    waitUntilBlocked: (tx: Transaction) => Promise<void>;
  }) => Promise<void>,
) {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl || !(await isDatabaseAvailable())) {
    console.warn("Skipping: database not available");
    return;
  }

  const removing = createDb(databaseUrl);
  const competing = createDb(databaseUrl);
  const email = `locking-${crypto.randomUUID()}@example.com`;

  try {
    const user = await createUserRecord(removing, {
      displayName: "Locking Tester",
      email,
      passwordHash: "unused",
    });
    const item = await createItemForUser(removing, user.id, {
      name: "Water plants",
      type: "want",
      rhythmDays: 3,
      lastTendedAt: new Date("2026-04-28T10:00:00.000Z"),
      status: "fresh",
    });
    await tendItemForUser(removing, user.id, item.id, REMOVED, "fresh");

    const [backend] = await competing.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`);

    await run({
      removing,
      competing,
      userId: user.id,
      itemId: item.id,
      async waitUntilBlocked(tx) {
        for (let attempt = 0; attempt < 200; attempt += 1) {
          const waiting = await tx.execute(
            sql`select 1 from pg_locks where pid = ${backend?.pid} and not granted`,
          );
          if (waiting.length > 0) {
            return;
          }
          await Bun.sleep(10);
        }
        throw new Error("Expected the competing change to wait for the item lock");
      },
    });
  } finally {
    await deleteUserByEmail(removing, email);
    await Promise.all([removing.$client.end(), competing.$client.end()]);
  }
}

function removeDayInside(tx: Transaction, userId: string, itemId: string) {
  return deleteItemEventsOnDayForUser(tx as unknown as Database, userId, itemId, isRemovedDay);
}

describe("removing a day while the item changes elsewhere", () => {
  it("does not restore the removed day when a backdated tend was waiting", async () => {
    await withTwoConnections(async ({ removing, competing, userId, itemId, waitUntilBlocked }) => {
      const backdated = new Date("2026-05-01T10:00:00.000Z");
      let tend: ReturnType<typeof tendItemForUser> | undefined;

      await removing.transaction(async (tx) => {
        await removeDayInside(tx, userId, itemId);
        tend = tendItemForUser(competing, userId, itemId, backdated, "fresh");
        await waitUntilBlocked(tx);
      });
      await tend;

      const events = await getEventsForItem(removing, userId, itemId);
      expect(events[0]?.tendedAt).toEqual(backdated);
      expect((await getItemForUser(removing, userId, itemId))?.lastTendedAt).toEqual(backdated);
    });
  });

  const competingChanges = {
    edit: (database: Database, userId: string, eventId: string) =>
      updateEventForUser(database, userId, eventId, new Date("2026-05-03T10:00:00.000Z")),
    removal: (database: Database, userId: string, eventId: string) =>
      deleteEventForUser(database, userId, eventId),
  };

  for (const [name, change] of Object.entries(competingChanges)) {
    it(`does not deadlock with a single-event ${name}`, async () => {
      await withTwoConnections(
        async ({ removing, competing, userId, itemId, waitUntilBlocked }) => {
          const [latest] = await getEventsForItem(removing, userId, itemId);
          if (!latest) {
            throw new Error("Expected a logged event");
          }
          let competingResult: Promise<unknown> | undefined;

          const removed = await removing.transaction(async (tx) => {
            await tx.execute(sql`select 1 from tend_items where id = ${itemId} for update`);
            competingResult = change(competing, userId, latest.id).catch((error) => error);
            await waitUntilBlocked(tx);
            return removeDayInside(tx, userId, itemId);
          });

          expect(removed?.deletedEvents).toBe(1);
          expect(await competingResult).toBeNull();
          expect(await getEventsForItem(removing, userId, itemId)).toHaveLength(1);
        },
      );
    });
  }
});
