import { describe, expect, it } from "bun:test";
import { decodeActivityCursor, encodeActivityCursor } from "@/lib/activity/cursor";

const position = {
  tendedAt: new Date("2026-06-13T12:00:00.123Z"),
  id: "0f8fad5b-d9cb-469f-a165-70867728950e",
};

describe("activity cursor", () => {
  it("round-trips the timestamp and id in a URL-safe string", () => {
    const cursor = encodeActivityCursor(position);
    expect(cursor).toMatch(/^[\w-]+$/);
    expect(decodeActivityCursor(cursor)).toEqual(position);
  });

  it("rejects anything that is not a timestamp and a UUID", () => {
    const encode = (value: string) => Buffer.from(value).toString("base64url");
    for (const cursor of [
      "nonsense",
      encode(position.id),
      encode(`yesterday|${position.id}`),
      encode("2026-06-13T12:00:00.000Z|1"),
      encode(`2026-06-13T12:00:00.000Z|${position.id}|extra`),
    ]) {
      expect(decodeActivityCursor(cursor)).toBeNull();
    }
  });
});
