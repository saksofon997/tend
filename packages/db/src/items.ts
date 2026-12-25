import { and, count, desc, eq, inArray, isNull, max, or, sql } from "drizzle-orm";
import { type ActivityEventFilter, activityEventFilterConditions } from "./activity-filters";
import type { Database, DbClient } from "./client";
import { tendEvents, tendItems } from "./schema";

export type TendItemRow = typeof tendItems.$inferSelect;
export type TendEventRow = typeof tendEvents.$inferSelect;

export interface ListItemsOptions {
  includeArchived?: boolean;
  lifeArea?: TendItemRow["lifeArea"];
}

export interface CreateItemInput {
  name: string;
  type: TendItemRow["type"];
  rhythmDays: number;
  lifeArea?: TendItemRow["lifeArea"] | null;
  lastTendedAt: Date;
  status: TendItemRow["status"];
  sharedWithUserId?: string | null;
}

export interface UpdateItemInput {
  name?: string;
  type?: TendItemRow["type"];
  rhythmDays?: number;
  lifeArea?: TendItemRow["lifeArea"] | null;
  lastTendedAt?: Date | null;
  status?: TendItemRow["status"];
  archivedAt?: Date | null;
  sharedWithUserId?: string | null;
}

function itemAccessFilter(userId: string, itemId: string) {
  return and(eq(tendItems.id, itemId), userItemsFilter(userId));
}

function itemOwnerFilter(userId: string, itemId: string) {
  return and(eq(tendItems.id, itemId), eq(tendItems.userId, userId));
}

function userItemsFilter(userId: string) {
  const filter = or(eq(tendItems.userId, userId), eq(tendItems.sharedWithUserId, userId));
  if (!filter) {
    throw new Error("Failed to build item access filter");
  }
  return filter;
}

// Lock (or update) the item row before touching its events, so lastTendedAt is never
// derived from history that a concurrent transaction is still changing.
async function lockItemForUser(tx: DbClient, userId: string, itemId: string): Promise<boolean> {
  const locked = await tx
    .select({ id: tendItems.id })
    .from(tendItems)
    .where(itemAccessFilter(userId, itemId))
    .for("update");

  return locked.length > 0;
}

export async function listItemsForUser(
  database: Database,
  userId: string,
  options: ListItemsOptions = {},
): Promise<TendItemRow[]> {
  const filters = [userItemsFilter(userId)];

  if (!options.includeArchived) {
    filters.push(isNull(tendItems.archivedAt));
  }

  if (options.lifeArea) {
    filters.push(eq(tendItems.lifeArea, options.lifeArea));
  }

  return database
    .select()
    .from(tendItems)
    .where(and(...filters))
    .orderBy(desc(tendItems.updatedAt));
}

export async function getItemForUser(
  database: Database,
  userId: string,
  itemId: string,
): Promise<TendItemRow | null> {
  const [item] = await database
    .select()
    .from(tendItems)
    .where(itemAccessFilter(userId, itemId))
    .limit(1);

  return item ?? null;
}

export async function createItemForUser(
  database: Database,
  userId: string,
  input: CreateItemInput,
): Promise<TendItemRow> {
  return database.transaction(async (tx) => {
    const [item] = await tx
      .insert(tendItems)
      .values({
        userId,
        name: input.name,
        type: input.type,
        rhythmDays: input.rhythmDays,
        lifeArea: input.lifeArea ?? null,
        lastTendedAt: input.lastTendedAt,
        status: input.status,
        sharedWithUserId: input.sharedWithUserId ?? null,
      })
      .returning();

    if (!item) {
      throw new Error("Failed to create item");
    }

    await tx.insert(tendEvents).values({
      itemId: item.id,
      tendedAt: input.lastTendedAt,
    });

    return item;
  });
}

export async function updateItemForUser(
  database: Database,
  userId: string,
  itemId: string,
  input: UpdateItemInput,
): Promise<TendItemRow | null> {
  return database.transaction(async (tx) => {
    const [item] = await tx
      .update(tendItems)
      .set({
        ...input,
        updatedAt: new Date(),
      })
      .where(itemAccessFilter(userId, itemId))
      .returning();

    if (!item) {
      return null;
    }

    if (input.lastTendedAt === undefined) {
      return item;
    }

    // null never erases history: the item falls back to its newest event.
    if (input.lastTendedAt) {
      await correctLatestEvent(tx, itemId, input.lastTendedAt);
    }
    return syncItemLastTendedFromEvents(tx, userId, itemId);
  });
}

// A later date is a tend nobody logged yet; an earlier one means the latest log was wrong.
async function correctLatestEvent(tx: DbClient, itemId: string, tendedAt: Date): Promise<void> {
  const [latest] = await tx
    .select({ id: tendEvents.id, tendedAt: tendEvents.tendedAt })
    .from(tendEvents)
    .where(eq(tendEvents.itemId, itemId))
    .orderBy(desc(tendEvents.tendedAt))
    .limit(1);

  if (latest && tendedAt.getTime() <= latest.tendedAt.getTime()) {
    await tx.update(tendEvents).set({ tendedAt }).where(eq(tendEvents.id, latest.id));
    return;
  }

  await tx.insert(tendEvents).values({ itemId, tendedAt });
}

export async function deleteItemForUser(
  database: Database,
  userId: string,
  itemId: string,
): Promise<boolean> {
  const deleted = await database
    .delete(tendItems)
    .where(itemOwnerFilter(userId, itemId))
    .returning({ id: tendItems.id });

  return deleted.length > 0;
}

export async function tendItemForUser(
  database: Database,
  userId: string,
  itemId: string,
  tendedAt: Date,
  status: TendItemRow["status"],
): Promise<{ item: TendItemRow; event: TendEventRow } | null> {
  return database.transaction(async (tx) => {
    if (!(await lockItemForUser(tx, userId, itemId))) {
      return null;
    }

    const [event] = await tx
      .insert(tendEvents)
      .values({
        itemId,
        tendedAt,
      })
      .returning();

    if (!event) {
      throw new Error("Failed to create tend event");
    }

    const item = await syncItemLastTendedFromEvents(tx, userId, itemId, { status });
    if (!item) {
      throw new Error("Failed to update tended item");
    }

    return { item, event };
  });
}

export interface RecentEventWithItem {
  event: TendEventRow;
  item: TendItemRow;
}

export async function listRecentEventsForUser(
  database: Database,
  userId: string,
  limit = 50,
  filter?: ActivityEventFilter,
): Promise<RecentEventWithItem[]> {
  const filterConditions = activityEventFilterConditions(filter);

  return database
    .select({
      event: tendEvents,
      item: tendItems,
    })
    .from(tendEvents)
    .innerJoin(tendItems, eq(tendEvents.itemId, tendItems.id))
    .where(and(userItemsFilter(userId), ...filterConditions))
    .orderBy(desc(tendEvents.tendedAt))
    .limit(limit);
}

export interface TendItemTally {
  itemId: string;
  itemName: string;
  count: number;
}

export interface TendTimeTally {
  tendedAt: Date;
  count: number;
}

/** Tend counts per item over the whole period, most recently tended item first. */
export async function tallyTendsByItemForUser(
  database: Database,
  userId: string,
  from?: Date,
): Promise<TendItemTally[]> {
  return database
    .select({ itemId: tendItems.id, itemName: tendItems.name, count: count() })
    .from(tendEvents)
    .innerJoin(tendItems, eq(tendEvents.itemId, tendItems.id))
    .where(and(userItemsFilter(userId), ...activityEventFilterConditions({ from })))
    .groupBy(tendItems.id)
    .orderBy(desc(max(tendEvents.tendedAt)));
}

/**
 * Tend counts per quarter hour over the whole period. Time zone offsets are multiples of 15 minutes,
 * so callers can place each tally on a local day without Postgres having to know the zone's name.
 */
export async function tallyTendsByQuarterHourForUser(
  database: Database,
  userId: string,
  from?: Date,
): Promise<TendTimeTally[]> {
  const quarterHour = sql<Date>`date_bin('15 minutes', ${tendEvents.tendedAt}, 'epoch'::timestamptz)`;

  return database
    .select({ tendedAt: quarterHour.mapWith(tendEvents.tendedAt), count: count() })
    .from(tendEvents)
    .innerJoin(tendItems, eq(tendEvents.itemId, tendItems.id))
    .where(and(userItemsFilter(userId), ...activityEventFilterConditions({ from })))
    .groupBy(quarterHour);
}

export const ITEM_EVENT_LIST_LIMIT = 20;
export const ITEM_EVENT_HISTORY_LIMIT = 2000;

export async function getRecentEventsForItem(
  database: Database,
  userId: string,
  itemId: string,
  limit = ITEM_EVENT_LIST_LIMIT,
): Promise<TendEventRow[]> {
  const item = await getItemForUser(database, userId, itemId);
  if (!item) {
    return [];
  }

  return database
    .select()
    .from(tendEvents)
    .where(eq(tendEvents.itemId, itemId))
    .orderBy(desc(tendEvents.tendedAt))
    .limit(limit);
}

/** Every tended instant, uncapped: item totals and calendar marks are wrong if any are missing. */
export async function getTendedInstantsForItem(
  database: Database,
  userId: string,
  itemId: string,
): Promise<Pick<TendEventRow, "tendedAt">[]> {
  return database
    .select({ tendedAt: tendEvents.tendedAt })
    .from(tendEvents)
    .innerJoin(tendItems, eq(tendEvents.itemId, tendItems.id))
    .where(itemAccessFilter(userId, itemId));
}

export async function getEventsForItem(
  database: Database,
  userId: string,
  itemId: string,
  limit = ITEM_EVENT_HISTORY_LIMIT,
): Promise<TendEventRow[]> {
  return getRecentEventsForItem(database, userId, itemId, limit);
}

export async function getEventForUser(
  database: DbClient,
  userId: string,
  eventId: string,
): Promise<{ event: TendEventRow; item: TendItemRow } | null> {
  const [row] = await database
    .select({
      event: tendEvents,
      item: tendItems,
    })
    .from(tendEvents)
    .innerJoin(tendItems, eq(tendEvents.itemId, tendItems.id))
    .where(and(eq(tendEvents.id, eventId), userItemsFilter(userId)))
    .limit(1);

  if (!row) {
    return null;
  }

  return row;
}

async function syncItemLastTendedFromEvents(
  tx: DbClient,
  userId: string,
  itemId: string,
  changes: Pick<UpdateItemInput, "status"> = {},
): Promise<TendItemRow | null> {
  const [latest] = await tx
    .select({ tendedAt: tendEvents.tendedAt })
    .from(tendEvents)
    .where(eq(tendEvents.itemId, itemId))
    .orderBy(desc(tendEvents.tendedAt))
    .limit(1);

  const lastTendedAt = latest?.tendedAt ?? null;

  const [item] = await tx
    .update(tendItems)
    .set({
      ...changes,
      lastTendedAt,
      updatedAt: new Date(),
    })
    .where(itemAccessFilter(userId, itemId))
    .returning();

  return item ?? null;
}

export async function updateEventForUser(
  database: Database,
  userId: string,
  eventId: string,
  tendedAt: Date,
): Promise<{ item: TendItemRow; event: TendEventRow } | null> {
  return database.transaction(async (tx) => {
    const owned = await getEventForUser(tx, userId, eventId);
    if (!owned || !(await lockItemForUser(tx, userId, owned.item.id))) {
      return null;
    }

    const [event] = await tx
      .update(tendEvents)
      .set({ tendedAt })
      .where(eq(tendEvents.id, eventId))
      .returning();

    if (!event) {
      return null;
    }

    const item = await syncItemLastTendedFromEvents(tx, userId, owned.item.id);
    if (!item) {
      return null;
    }

    return { item, event };
  });
}

export async function deleteEventForUser(
  database: Database,
  userId: string,
  eventId: string,
): Promise<{ item: TendItemRow } | null> {
  return database.transaction(async (tx) => {
    const owned = await getEventForUser(tx, userId, eventId);
    if (!owned || !(await lockItemForUser(tx, userId, owned.item.id))) {
      return null;
    }

    const deleted = await tx
      .delete(tendEvents)
      .where(eq(tendEvents.id, eventId))
      .returning({ id: tendEvents.id });

    if (deleted.length === 0) {
      return null;
    }

    const item = await syncItemLastTendedFromEvents(tx, userId, owned.item.id);
    if (!item) {
      return null;
    }

    return { item };
  });
}

/**
 * Removes every event whose instant `isOnDay` accepts, or none of them if any step fails.
 * The caller supplies the day rule so removal matches the calendar's markers exactly.
 */
export async function deleteItemEventsOnDayForUser(
  database: Database,
  userId: string,
  itemId: string,
  isOnDay: (tendedAt: Date) => boolean,
): Promise<{ item: TendItemRow; deletedEvents: number } | null> {
  return database.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(tendItems)
      .where(itemAccessFilter(userId, itemId))
      .limit(1)
      .for("update");

    if (!existing) {
      return null;
    }

    const events = await tx
      .select({ id: tendEvents.id, tendedAt: tendEvents.tendedAt })
      .from(tendEvents)
      .where(eq(tendEvents.itemId, itemId));
    const eventIds = events.filter((event) => isOnDay(event.tendedAt)).map((event) => event.id);

    if (eventIds.length === 0) {
      return { item: existing, deletedEvents: 0 };
    }

    const deleted = await tx
      .delete(tendEvents)
      .where(inArray(tendEvents.id, eventIds))
      .returning({ id: tendEvents.id });

    const item = await syncItemLastTendedFromEvents(tx, userId, itemId);
    if (!item) {
      throw new Error("Failed to update item after removing events");
    }

    return { item, deletedEvents: deleted.length };
  });
}

export async function deleteItemsForUser(database: Database, userId: string): Promise<number> {
  const deleted = await database
    .delete(tendItems)
    .where(eq(tendItems.userId, userId))
    .returning({ id: tendItems.id });

  return deleted.length;
}
