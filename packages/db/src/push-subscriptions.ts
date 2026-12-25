import { and, eq } from "drizzle-orm";
import type { Database } from "./client";
import { pushSubscriptions } from "./schema";

export type PushSubscriptionRow = typeof pushSubscriptions.$inferSelect;

export interface UpsertPushSubscriptionInput {
  token: string;
  platform: string;
  locale?: string;
}

export async function upsertPushSubscriptionForUser(
  database: Database,
  userId: string,
  input: UpsertPushSubscriptionInput,
): Promise<PushSubscriptionRow> {
  const now = new Date();
  const [subscription] = await database
    .insert(pushSubscriptions)
    .values({
      userId,
      token: input.token,
      platform: input.platform,
      locale: input.locale,
      updatedAt: now,
    })
    // App launch re-saves the same token; keep send history so the job cannot
    // notify again every 30 minutes inside the current availability window.
    .onConflictDoUpdate({
      target: pushSubscriptions.token,
      set: {
        userId,
        platform: input.platform,
        // Drizzle skips undefined, so app versions that send no locale keep the saved one.
        locale: input.locale,
        updatedAt: now,
      },
    })
    .returning();

  if (!subscription) {
    throw new Error("Failed to save push subscription");
  }

  return subscription;
}

export async function deletePushSubscriptionForUser(
  database: Database,
  userId: string,
  token: string,
): Promise<boolean> {
  const deleted = await database
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.token, token)))
    .returning({ id: pushSubscriptions.id, userId: pushSubscriptions.userId });

  return deleted.length > 0;
}

export async function deletePushSubscriptionByToken(
  database: Database,
  token: string,
): Promise<boolean> {
  const deleted = await database
    .delete(pushSubscriptions)
    .where(eq(pushSubscriptions.token, token))
    .returning({ id: pushSubscriptions.id });

  return deleted.length > 0;
}

export async function listPushSubscriptions(database: Database): Promise<PushSubscriptionRow[]> {
  return database.select().from(pushSubscriptions).orderBy(pushSubscriptions.createdAt);
}

export async function listPushSubscriptionsForUser(
  database: Database,
  userId: string,
): Promise<PushSubscriptionRow[]> {
  return database
    .select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId))
    .orderBy(pushSubscriptions.createdAt);
}

export async function markPushSubscriptionNotified(
  database: Database,
  subscriptionId: string,
  input: {
    itemId: string;
    notifiedAt: Date;
  },
): Promise<PushSubscriptionRow | null> {
  const [subscription] = await database
    .update(pushSubscriptions)
    .set({
      lastNotifiedItemId: input.itemId,
      lastNotifiedAt: input.notifiedAt,
      updatedAt: input.notifiedAt,
    })
    .where(eq(pushSubscriptions.id, subscriptionId))
    .returning();

  return subscription ?? null;
}

export async function markPushSubscriptionWeeklySupport(
  database: Database,
  subscriptionId: string,
  notifiedAt: Date,
): Promise<PushSubscriptionRow | null> {
  const [subscription] = await database
    .update(pushSubscriptions)
    .set({
      lastWeeklySupportAt: notifiedAt,
      updatedAt: notifiedAt,
    })
    .where(eq(pushSubscriptions.id, subscriptionId))
    .returning();

  return subscription ?? null;
}
