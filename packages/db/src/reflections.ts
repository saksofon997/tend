import { and, desc, eq, gte, lt, lte } from "drizzle-orm";
import type { Database, DbClient } from "./client";
import { reflectionSaveOrders, reflections } from "./schema";

export type ReflectionRow = typeof reflections.$inferSelect;

export interface ReflectionSaveOrderInput {
  writerId: string;
  revision: number;
}

const SAVE_ORDER_RETENTION_MS = 24 * 60 * 60 * 1000;

export interface ListReflectionsOptions {
  from?: string;
  to?: string;
}

export async function listReflectionsForUser(
  database: Database,
  userId: string,
  options: ListReflectionsOptions = {},
): Promise<ReflectionRow[]> {
  const filters = [eq(reflections.userId, userId)];

  if (options.from) {
    filters.push(gte(reflections.entryDate, options.from));
  }

  if (options.to) {
    filters.push(lte(reflections.entryDate, options.to));
  }

  return database
    .select()
    .from(reflections)
    .where(and(...filters))
    .orderBy(desc(reflections.entryDate));
}

export async function getReflectionForUser(
  database: DbClient,
  userId: string,
  entryDate: string,
): Promise<ReflectionRow | null> {
  const [row] = await database
    .select()
    .from(reflections)
    .where(and(eq(reflections.userId, userId), eq(reflections.entryDate, entryDate)))
    .limit(1);

  return row ?? null;
}

export async function upsertReflectionForUser(
  database: DbClient,
  userId: string,
  input: { entryDate: string; body: string },
): Promise<ReflectionRow> {
  const now = new Date();
  const [row] = await database
    .insert(reflections)
    .values({
      userId,
      entryDate: input.entryDate,
      body: input.body,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [reflections.userId, reflections.entryDate],
      set: {
        body: input.body,
        updatedAt: now,
      },
    })
    .returning();

  if (!row) {
    throw new Error("Failed to save reflection");
  }

  return row;
}

export async function deleteReflectionForUser(
  database: DbClient,
  userId: string,
  entryDate: string,
): Promise<boolean> {
  const deleted = await database
    .delete(reflections)
    .where(and(eq(reflections.userId, userId), eq(reflections.entryDate, entryDate)))
    .returning({ id: reflections.id });

  return deleted.length > 0;
}

/**
 * Applies a write unless the same client already saved a newer revision of this date.
 * Returns the leaf as stored, which is the newer one when the write was stale.
 */
export async function saveOrderedReflectionForUser(
  database: Database,
  userId: string,
  input: { entryDate: string; body: string; order: ReflectionSaveOrderInput },
): Promise<ReflectionRow | null> {
  const { entryDate, body, order } = input;

  return database.transaction(async (tx) => {
    const now = new Date();
    const [accepted] = await tx
      .insert(reflectionSaveOrders)
      .values({ userId, entryDate, ...order, savedAt: now })
      .onConflictDoUpdate({
        target: [
          reflectionSaveOrders.userId,
          reflectionSaveOrders.entryDate,
          reflectionSaveOrders.writerId,
        ],
        set: { revision: order.revision, savedAt: now },
        setWhere: lt(reflectionSaveOrders.revision, order.revision),
      })
      .returning({ revision: reflectionSaveOrders.revision });

    if (!accepted) {
      return getReflectionForUser(tx, userId, entryDate);
    }

    await tx
      .delete(reflectionSaveOrders)
      .where(
        and(
          eq(reflectionSaveOrders.userId, userId),
          lt(reflectionSaveOrders.savedAt, new Date(now.getTime() - SAVE_ORDER_RETENTION_MS)),
        ),
      );

    if (body.trim().length === 0) {
      await deleteReflectionForUser(tx, userId, entryDate);
      return null;
    }

    return upsertReflectionForUser(tx, userId, { entryDate, body });
  });
}
