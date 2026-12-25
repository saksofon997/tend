import type { ActivityEventPosition } from "@tend/db";
import { z } from "zod";

const positionSchema = z.tuple([z.string().datetime(), z.string().uuid()]);

export function encodeActivityCursor(position: ActivityEventPosition): string {
  return Buffer.from(`${position.tendedAt.toISOString()}|${position.id}`).toString("base64url");
}

export function decodeActivityCursor(cursor: string): ActivityEventPosition | null {
  const parsed = positionSchema.safeParse(
    Buffer.from(cursor, "base64url").toString("utf8").split("|"),
  );
  if (!parsed.success) {
    return null;
  }

  const [tendedAt, id] = parsed.data;
  return { tendedAt: new Date(tendedAt), id };
}
