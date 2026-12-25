import { jsonData, jsonError } from "@/lib/api";
import { isErrorResponse, requireUser } from "@/lib/auth/require-user";
import { getDb } from "@/lib/db";
import { serializeItem } from "@/lib/items/serialize";
import { getSharedUserMapForItems, sharedUserForItem } from "@/lib/items/sharing";
import { itemIdSchema } from "@/lib/items/validation";
import { calendarDateSchema, formatZodError } from "@/lib/reflections/validation";
import { timezoneForUser } from "@/lib/users/timezone";
import { deleteItemEventsOnDayForUser } from "@tend/db";
import { calendarDateString } from "@tend/domain";

type RouteContext = {
  params: Promise<{ id: string; date: string }>;
};

export const runtime = "nodejs";

export async function DELETE(request: Request, context: RouteContext) {
  const userOrError = await requireUser(request);
  if (isErrorResponse(userOrError)) {
    return userOrError;
  }

  const { id, date } = await context.params;
  if (!itemIdSchema.safeParse(id).success) {
    return jsonError("Item not found", 404);
  }

  const parsedDate = calendarDateSchema.safeParse(date);
  if (!parsedDate.success) {
    return jsonError(formatZodError(parsedDate.error), 400);
  }

  const database = getDb();
  const timeZone = await timezoneForUser(database, userOrError.id);
  const result = await deleteItemEventsOnDayForUser(
    database,
    userOrError.id,
    id,
    (tendedAt) => calendarDateString(tendedAt, timeZone) === parsedDate.data,
  );
  if (!result) {
    return jsonError("Item not found", 404);
  }

  const sharedUserMap = await getSharedUserMapForItems(database, userOrError.id, [result.item]);

  return jsonData({
    item: serializeItem(
      result.item,
      new Date(),
      sharedUserForItem(result.item, userOrError.id, sharedUserMap),
      userOrError.id,
      timeZone,
    ),
    deletedEvents: result.deletedEvents,
  });
}
