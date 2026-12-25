import { afterEach, beforeEach, describe, expect, it, jest } from "bun:test";
import {
  REFLECTION_SAVE_DELAY_MS,
  type ReflectionSaveOrder,
  type ReflectionSaveState,
  type ReflectionWriter,
  createReflectionAutosave,
  createReflectionWriter,
} from "../src";

const TODAY = "2026-08-26";
const YESTERDAY = "2026-08-25";

interface HeldRequest {
  entryDate: string;
  body: string;
  release: () => Promise<void>;
  fail: () => Promise<void>;
}

async function settle() {
  for (let turn = 0; turn < 10; turn += 1) {
    await Promise.resolve();
  }
}

/** Applies each write when its response is released, so release order decides what is stored. */
function createHeldServer() {
  const stored = new Map<string, string>();
  const requests: HeldRequest[] = [];

  function put(entryDate: string, body: string) {
    return new Promise<string | null>((resolve, reject) => {
      requests.push({
        entryDate,
        body,
        release: () => {
          if (body.trim()) {
            stored.set(entryDate, body);
          } else {
            stored.delete(entryDate);
          }
          resolve(stored.get(entryDate) ?? null);
          return settle();
        },
        fail: () => {
          reject(new Error("offline"));
          return settle();
        },
      });
    });
  }

  function request(index: number): HeldRequest {
    const held = requests[index];
    if (!held) {
      throw new Error(`Request ${index} was not sent`);
    }
    return held;
  }

  return { stored, requests, request, put };
}

function openEditor(writer: ReflectionWriter<string | null>) {
  const states: Record<string, ReflectionSaveState> = {};
  const saved: Array<[string, string | null]> = [];
  const autosave = createReflectionAutosave({
    writer,
    onSaved: (entryDate, body) => saved.push([entryDate, body]),
    onStateChange: (entryDate, state) => {
      states[entryDate] = state;
    },
  });
  return { autosave, states, saved };
}

function passDebounce() {
  jest.advanceTimersByTime(REFLECTION_SAVE_DELAY_MS);
}

describe("reflection autosave", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("does not let a slow first save overwrite newer writing", async () => {
    const server = createHeldServer();
    const { autosave, states } = openEditor(createReflectionWriter(server.put));

    autosave.edit(TODAY, "first");
    passDebounce();
    autosave.edit(TODAY, "first and more");
    passDebounce();

    for (const held of [...server.requests].reverse()) {
      await held.release();
    }
    expect(states[TODAY]).toEqual({ status: "saving" });
    await server.request(1).release();

    expect(server.stored.get(TODAY)).toBe("first and more");
    expect(states[TODAY]).toEqual({ status: "saved" });
  });

  it("does not let a slow first save restore a cleared page", async () => {
    const server = createHeldServer();
    const { autosave, saved } = openEditor(createReflectionWriter(server.put));

    autosave.edit(TODAY, "first");
    passDebounce();
    autosave.edit(TODAY, "");
    passDebounce();

    for (const held of [...server.requests].reverse()) {
      await held.release();
    }
    await server.request(1).release();

    expect(server.stored.has(TODAY)).toBe(false);
    expect(saved.at(-1)).toEqual([TODAY, null]);
  });

  it("sends only the newest of several drafts written during a slow save", async () => {
    const server = createHeldServer();
    const { autosave } = openEditor(createReflectionWriter(server.put));

    for (const body of ["one", "two", "three"]) {
      autosave.edit(TODAY, body);
      passDebounce();
    }
    await server.request(0).release();
    await server.request(1).release();

    expect(server.requests.map((held) => held.body)).toEqual(["one", "three"]);
  });

  it("waits for a pause in writing before saving", () => {
    const server = createHeldServer();
    const { autosave, states } = openEditor(createReflectionWriter(server.put));

    autosave.edit(TODAY, "a");
    jest.advanceTimersByTime(REFLECTION_SAVE_DELAY_MS - 1);
    autosave.edit(TODAY, "ab");
    jest.advanceTimersByTime(REFLECTION_SAVE_DELAY_MS - 1);
    expect(server.requests).toHaveLength(0);
    expect(states[TODAY]).toEqual({ status: "pending" });

    jest.advanceTimersByTime(1);
    expect(server.requests.map((held) => held.body)).toEqual(["ab"]);
  });

  it("does not report an older save as saved while newer writing is pending", async () => {
    const server = createHeldServer();
    const { autosave, states } = openEditor(createReflectionWriter(server.put));

    autosave.edit(TODAY, "first");
    passDebounce();
    autosave.edit(TODAY, "second");
    await server.request(0).release();

    expect(states[TODAY]).toEqual({ status: "pending" });
  });

  it("still saves the newest draft after an earlier save fails", async () => {
    const server = createHeldServer();
    const { autosave, states } = openEditor(createReflectionWriter(server.put));

    autosave.edit(TODAY, "first");
    passDebounce();
    autosave.edit(TODAY, "second");
    passDebounce();
    await server.request(0).fail();
    expect(states[TODAY]).toEqual({ status: "saving" });
    await server.request(1).release();

    expect(server.stored.get(TODAY)).toBe("second");
    expect(states[TODAY]).toEqual({ status: "saved" });
  });

  it("keeps each page's feedback separate and does not hold up other pages", async () => {
    const server = createHeldServer();
    const { autosave, states } = openEditor(createReflectionWriter(server.put));

    autosave.edit(YESTERDAY, "yesterday");
    autosave.edit(TODAY, "today");
    passDebounce();
    await server.request(1).release();
    expect(states[TODAY]).toEqual({ status: "saved" });
    expect(states[YESTERDAY]).toEqual({ status: "saving" });

    await server.request(0).fail();
    expect(states[TODAY]).toEqual({ status: "saved" });
    expect(states[YESTERDAY]).toMatchObject({ status: "error", error: new Error("offline") });
  });

  it("queues a reopened editor behind writes from the one that closed", async () => {
    const server = createHeldServer();
    const writer = createReflectionWriter(server.put);
    const closed = openEditor(writer);
    closed.autosave.edit(TODAY, "one");
    passDebounce();
    closed.autosave.edit(TODAY, "two");
    passDebounce();
    closed.autosave.cancelScheduled();

    const reopened = openEditor(writer);
    reopened.autosave.edit(TODAY, "three");
    passDebounce();
    await server.request(0).release();
    await server.request(1).release();

    expect(server.requests.map((held) => held.body)).toEqual(["one", "three"]);
    expect(reopened.states[TODAY]).toEqual({ status: "saved" });
  });

  it("cancels drafts that are still waiting for a pause", () => {
    const server = createHeldServer();
    const { autosave } = openEditor(createReflectionWriter(server.put));

    autosave.edit(TODAY, "first");
    autosave.cancelScheduled();
    passDebounce();

    expect(server.requests).toHaveLength(0);
  });

  it("shows and follows unsaved writing when the editor reopens", async () => {
    const server = createHeldServer();
    const writer = createReflectionWriter(server.put);
    const closed = openEditor(writer);
    closed.autosave.edit(TODAY, "one");
    closed.autosave.edit(YESTERDAY, "earlier");
    passDebounce();
    closed.autosave.edit(TODAY, "two");
    passDebounce();

    const reopened = openEditor(writer);
    expect(reopened.autosave.resume()).toEqual({ [TODAY]: "two", [YESTERDAY]: "earlier" });
    expect(reopened.states[TODAY]).toEqual({ status: "saving" });

    await server.request(1).fail();
    await server.request(0).release();
    await server.request(2).release();

    expect(reopened.states[TODAY]).toEqual({ status: "saved" });
    expect(reopened.saved.at(-1)).toEqual([TODAY, "two"]);
    expect(reopened.states[YESTERDAY]).toMatchObject({ status: "error" });
  });

  it("has nothing to resume once every write settled", async () => {
    const server = createHeldServer();
    const writer = createReflectionWriter(server.put);
    openEditor(writer).autosave.edit(TODAY, "one");
    passDebounce();
    await server.request(0).release();

    expect(openEditor(writer).autosave.resume()).toEqual({});
  });

  it("does not send queued or later writes after the writer closes", async () => {
    const server = createHeldServer();
    const writer = createReflectionWriter(server.put);
    const { autosave, states } = openEditor(writer);
    autosave.edit(TODAY, "one");
    passDebounce();
    autosave.edit(TODAY, "two");
    passDebounce();

    writer.close();
    await server.request(0).release();
    autosave.edit(YESTERDAY, "later");
    passDebounce();
    await settle();

    expect(server.requests).toHaveLength(1);
    expect(states[TODAY]?.status).toBe("error");
    expect(states[YESTERDAY]?.status).toBe("error");
  });

  it("numbers writes in the order they are sent", async () => {
    const orders: ReflectionSaveOrder[] = [];
    const writer = createReflectionWriter(async (_date, _body, order) => {
      orders.push(order);
    });
    await writer.write(TODAY, "one");
    await writer.write(TODAY, "two");

    expect(orders.map((order) => order.revision)).toEqual([1, 2]);
    expect(orders[0]?.writerId).toBe(orders[1]?.writerId);
  });
});
