import { jsonData, jsonError } from "@/lib/api";
import { isErrorResponse, requireUser } from "@/lib/auth/require-user";
import { getDb } from "@/lib/db";
import { serializeItem, serializeTendEvent, statusForItem } from "@/lib/items/serialize";
import { getSharedUserMapForItems, sharedUserForItem } from "@/lib/items/sharing";
import { tendedInstant } from "@/lib/items/tended-day";
import { formatZodError, tendItemSchema } from "@/lib/items/validation";
import { timezoneForUser } from "@/lib/users/timezone";
import { getItemForUser, tendItemForUser } from "@tend/db";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const runtime = "nodejs";

export async function POST(request: Request, context: RouteContext) {
  const userOrError = await requireUser(request);
  if (isErrorResponse(userOrError)) {
    return userOrError;
  }

  const { id } = await context.params;

  let body: unknown = {};
  if (request.headers.get("content-length") !== "0") {
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON body", 400);
    }
  }

  const parsed = tendItemSchema.safeParse(body);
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
  const tendedAt = tendedInstant(parsed.data.tendedOn, parsed.data.tendedAt ?? now, timeZone, now);
  const lastTendedAt =
    existing.lastTendedAt && existing.lastTendedAt.getTime() > tendedAt.getTime()
      ? existing.lastTendedAt
      : tendedAt;
  const status = statusForItem({ lastTendedAt, rhythmDays: existing.rhythmDays }, now, timeZone);

  const result = await tendItemForUser(database, userOrError.id, id, tendedAt, status);
  if (!result) {
    return jsonError("Item not found", 404);
  }
  const sharedUserMap = await getSharedUserMapForItems(database, userOrError.id, [result.item]);

  return jsonData({
    item: serializeItem(
      result.item,
      now,
      sharedUserForItem(result.item, userOrError.id, sharedUserMap),
      userOrError.id,
      timeZone,
    ),
    event: serializeTendEvent(result.event),
  });
}
