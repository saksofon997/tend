import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { reflectionWriterFor } from "@/lib/reflections/save";

const realFetch = globalThis.fetch;

describe("reflectionWriterFor", () => {
  let sent: Array<{ body: string; userId: string }>;
  let release: () => void;

  beforeEach(() => {
    sent = [];
    const held = Promise.withResolvers<void>();
    release = held.resolve;
    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      sent.push(JSON.parse(String(init.body)));
      await held.promise;
      return Response.json({ entry: null });
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it("keeps one writer per account and names the account in each write", async () => {
    const writer = reflectionWriterFor("a");
    expect(reflectionWriterFor("a")).toBe(writer);
    release();
    await writer.write("2026-08-26", "mine");
    expect(sent[0]).toMatchObject({ body: "mine", userId: "a" });
  });

  it("does not send a queued draft after another account opens reflections", async () => {
    const writer = reflectionWriterFor("a");
    const first = writer.write("2026-08-26", "first");
    const queued = writer.write("2026-08-26", "second").catch((error: unknown) => error);

    reflectionWriterFor("b");
    release();
    await first;

    expect(await queued).toBeInstanceOf(Error);
    expect(sent.map(({ body }) => body)).toEqual(["first"]);
  });

  it("rejects when the server refuses the write", async () => {
    globalThis.fetch = (async () =>
      Response.json({ error: "no" }, { status: 409 })) as unknown as typeof fetch;
    await expect(reflectionWriterFor("a").write("2026-08-26", "x")).rejects.toThrow("save-failed");
  });
});
