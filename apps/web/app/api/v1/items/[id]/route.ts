import { jsonData, jsonError } from "@/lib/api";
import { isErrorResponse, requireUser } from "@/lib/auth/require-user";
import { getDb } from "@/lib/db";
import { serializeItem, serializeTendEvent, statusForItem } from "@/lib/items/serialize";
import {
  getSharedUserMapForItems,
  resolveSharedWithUserId,
  sharedUserForItem,
} from "@/lib/items/sharing";
import { formatZodError, updateItemSchema } from "@/lib/items/validation";
import { timezoneForUser } from "@/lib/users/timezone";
import {
  ITEM_EVENT_LIST_LIMIT,
  deleteItemForUser,
  getEventsForItem,
  getItemForUser,
  updateItemForUser,
} from "@tend/db";
import { buildItemRegularity, calendarDaysBetween } from "@tend/domain";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const runtime = "nodejs";

export async function GET(_request: Request, context: RouteContext) {
  const userOrError = await requireUser(_request);
  if (isErrorResponse(userOrError)) {
    return userOrError;
  }

  const { id } = await context.params;
  const now = new Date();
  const database = getDb();
  const item = await getItemForUser(database, userOrError.id, id);

  if (!item) {
    return jsonError("Item not found", 404);
  }

  const [events, sharedUserMap, timeZone] = await Promise.all([
    getEventsForItem(database, userOrError.id, id),
    getSharedUserMapForItems(database, userOrError.id, [item]),
    timezoneForUser(database, userOrError.id),
  ]);

  return jsonData({
    item: serializeItem(
      item,
      now,
      sharedUserForItem(item, userOrError.id, sharedUserMap),
      userOrError.id,
      timeZone,
    ),
    recentEvents: events.slice(0, ITEM_EVENT_LIST_LIMIT).map(serializeTendEvent),
    regularity: buildItemRegularity(events, now, timeZone),
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  const userOrError = await requireUser(request);
  if (isErrorResponse(userOrError)) {
    return userOrError;
  }

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = updateItemSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  const database = getDb();
  const existing = await getItemForUser(database, userOrError.id, id);
  if (!existing) {
    return jsonError("Item not found", 404);
  }

  const now = new Date();
  const timeZone = await timezoneForUser(database, userOrError.id);
  // Forms send a whole date at noon UTC, so the same day means the user left it alone.
  const keepsLastTendedDay =
    parsed.data.lastTendedAt &&
    existing.lastTendedAt &&
    calendarDaysBetween(existing.lastTendedAt, parsed.data.lastTendedAt, timeZone) === 0;
  const nextLastTendedAt =
    parsed.data.lastTendedAt === undefined || keepsLastTendedDay
      ? existing.lastTendedAt
      : parsed.data.lastTendedAt;
  const nextRhythmDays = parsed.data.rhythmDays ?? existing.rhythmDays;

  const updatePayload: {
    name?: string;
    type?: typeof existing.type;
    rhythmDays?: number;
    lifeArea?: typeof existing.lifeArea | null;
    lastTendedAt?: Date | null;
    status?: typeof existing.status;
    archivedAt?: Date | null;
    sharedWithUserId?: string | null;
  } = {};

  if (parsed.data.name !== undefined) {
    updatePayload.name = parsed.data.name;
  }
  if (parsed.data.type !== undefined) {
    updatePayload.type = parsed.data.type;
  }
  if (parsed.data.rhythmDays !== undefined) {
    updatePayload.rhythmDays = parsed.data.rhythmDays;
  }
  if (parsed.data.lifeArea !== undefined) {
    updatePayload.lifeArea = parsed.data.lifeArea;
  }
  if (parsed.data.lastTendedAt !== undefined && !keepsLastTendedDay) {
    updatePayload.lastTendedAt = parsed.data.lastTendedAt;
  }
  if (parsed.data.archived === true) {
    updatePayload.archivedAt = now;
  }
  if (parsed.data.archived === false) {
    updatePayload.archivedAt = null;
  }

  if (parsed.data.sharedWithEmail !== undefined) {
    try {
      const sharedWithUserId = await resolveSharedWithUserId(
        database,
        userOrError,
        parsed.data.sharedWithEmail,
      );
      // A collaborator sees the owner as their friend; resending that email must not replace the collaborator.
      if (sharedWithUserId !== existing.userId) {
        updatePayload.sharedWithUserId = sharedWithUserId;
      }
    } catch (error) {
      return jsonError(error instanceof Error ? error.message : "Unable to share this item", 400);
    }
  }

  updatePayload.status = statusForItem(
    { lastTendedAt: nextLastTendedAt, rhythmDays: nextRhythmDays },
    now,
    timeZone,
  );

  const item = await updateItemForUser(database, userOrError.id, id, updatePayload);
  if (!item) {
    return jsonError("Item not found", 404);
  }
  const sharedUserMap = await getSharedUserMapForItems(database, userOrError.id, [item]);

  return jsonData({
    item: serializeItem(
      item,
      now,
      sharedUserForItem(item, userOrError.id, sharedUserMap),
      userOrError.id,
      timeZone,
    ),
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  const userOrError = await requireUser(request);
  if (isErrorResponse(userOrError)) {
    return userOrError;
  }

  const { id } = await context.params;
  const url = new URL(request.url);

  if (url.searchParams.get("confirm") !== "true") {
    return jsonError("Add ?confirm=true to permanently delete this item", 400);
  }

  const deleted = await deleteItemForUser(getDb(), userOrError.id, id);
  if (!deleted) {
    return jsonError("Item not found", 404);
  }

  return jsonData({ ok: true });
}
