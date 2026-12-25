import { describe, expect, it } from "bun:test";
import { ReflectionAutosave, ReflectionAutosaves } from "../src/reflection-autosave";

const DAY = "2026-09-20";

function controlledSaves() {
  const calls: Array<{
    date: string;
    body: string;
    succeed: () => Promise<void>;
    fail: () => Promise<void>;
  }> = [];
  const save = (date: string, body: string) =>
    new Promise<void>((resolve, reject) => {
      const finish = async (settle: () => void) => {
        settle();
        await Bun.sleep(0);
      };
      calls.push({
        date,
        body,
        succeed: () => finish(resolve),
        fail: () => finish(() => reject(new Error("offline"))),
      });
    });
  return { calls, save, bodies: () => calls.map((call) => call.body) };
}

describe("ReflectionAutosave", () => {
  it("saves once after typing pauses", async () => {
    const { bodies, save } = controlledSaves();
    const autosave = new ReflectionAutosave(save, 5);

    autosave.edit(DAY, "A");
    autosave.edit(DAY, "A quiet day");
    expect(bodies()).toEqual([]);
    await Bun.sleep(20);

    expect(bodies()).toEqual(["A quiet day"]);
  });

  it("sends pending edits for every day on flush without repeating them later", async () => {
    const { calls, save } = controlledSaves();
    const autosave = new ReflectionAutosave(save, 5);

    autosave.edit(DAY, "Today");
    autosave.edit("2026-09-19", "Yesterday");
    autosave.flush();
    expect(calls.map(({ date, body }) => [date, body])).toEqual([
      [DAY, "Today"],
      ["2026-09-19", "Yesterday"],
    ]);

    await Bun.sleep(20);
    expect(calls).toHaveLength(2);
  });

  it("keeps a failed draft and retries it when reflections reopen", async () => {
    const { calls, bodies, save } = controlledSaves();
    const autosave = new ReflectionAutosave(save);

    autosave.edit(DAY, "Last sentence");
    autosave.flush();
    await calls[0]?.fail();
    expect(autosave.getSnapshot()).toMatchObject({
      bodies: { [DAY]: "Last sentence" },
      saveState: "error",
      error: new Error("offline"),
    });

    autosave.resume();
    expect(bodies()).toEqual(["Last sentence", "Last sentence"]);
    await calls[1]?.succeed();
    expect(autosave.getSnapshot()).toMatchObject({ saveState: "saved", error: null });
  });

  it("sends an edit made during a save after that save finishes", async () => {
    const { calls, bodies, save } = controlledSaves();
    const autosave = new ReflectionAutosave(save);

    autosave.edit(DAY, "First");
    autosave.flush();
    autosave.edit(DAY, "First, then second");
    autosave.flush();
    expect(bodies()).toEqual(["First"]);

    await calls[0]?.succeed();
    expect(bodies()).toEqual(["First", "First, then second"]);
  });

  it("does not wait for an older save when suspending, and settles on the newest text", async () => {
    const { calls, bodies, save } = controlledSaves();
    const autosave = new ReflectionAutosave(save);

    autosave.edit(DAY, "Old");
    autosave.flush();
    autosave.edit(DAY, "New");
    autosave.flushBeforeSuspend();
    autosave.flushBeforeSuspend();
    expect(bodies()).toEqual(["Old", "New"]);

    await calls[1]?.succeed();
    await calls[0]?.succeed();
    expect(bodies()).toEqual(["Old", "New", "New"]);
    await calls[2]?.succeed();
    expect(autosave.getSnapshot().saveState).toBe("saved");
  });

  it("keeps the newest text unsaved when the save that corrects an overlap fails", async () => {
    const { calls, bodies, save } = controlledSaves();
    const autosave = new ReflectionAutosave(save);

    autosave.edit(DAY, "Old");
    autosave.flush();
    autosave.edit(DAY, "New");
    autosave.flushBeforeSuspend();
    await calls[1]?.succeed();
    await calls[0]?.succeed();
    await calls[2]?.fail();
    expect(autosave.getSnapshot().saveState).toBe("error");

    await autosave.reload(async () => [{ entryDate: DAY, body: "Old" }]);
    expect(autosave.getSnapshot().bodies[DAY]).toBe("New");

    autosave.resume();
    expect(bodies()).toEqual(["Old", "New", "New", "New"]);
    await calls[3]?.succeed();
    expect(autosave.getSnapshot().saveState).toBe("saved");
  });

  it("waits for saves before reloading and then takes the listed text", async () => {
    const { calls, save } = controlledSaves();
    const autosave = new ReflectionAutosave(save);
    let listed = false;

    autosave.edit(DAY, "Mine");
    autosave.flush();
    const reloading = autosave.reload(async () => {
      listed = true;
      return [{ entryDate: DAY, body: "Changed on another device" }];
    });
    await Bun.sleep(0);
    expect(listed).toBe(false);

    await calls[0]?.succeed();
    await reloading;
    expect(autosave.getSnapshot().bodies[DAY]).toBe("Changed on another device");
  });

  it("does not let a reload replace failed drafts or edits made while it runs", async () => {
    const { calls, save } = controlledSaves();
    const autosave = new ReflectionAutosave(save);
    const otherDay = "2026-09-19";

    autosave.edit(DAY, "Saved");
    autosave.edit(otherDay, "Failed draft");
    autosave.flush();
    await calls[0]?.succeed();
    await calls[1]?.fail();

    await autosave.reload(async () => {
      autosave.edit(DAY, "Typed during reload");
      return [];
    });
    expect(autosave.getSnapshot().bodies).toEqual({
      [DAY]: "Typed during reload",
      [otherDay]: "Failed draft",
    });
    autosave.flush();
  });
});

describe("ReflectionAutosaves", () => {
  it("keeps each person's drafts apart and returns them to the same person", () => {
    const autosaves = new ReflectionAutosaves();
    const save = async () => undefined;
    const first = autosaves.open("user-a", save);
    first.edit(DAY, "Private");
    first.flush();

    expect(autosaves.open("user-b", save).getSnapshot().bodies).toEqual({});
    expect(autosaves.open("user-a", save)).toBe(first);
  });

  it("does not send a failed draft when the next person signs out", async () => {
    const autosaves = new ReflectionAutosaves();
    const first = controlledSaves();
    const second = controlledSaves();
    autosaves.open("user-a", first.save).edit(DAY, "Private");
    const signingOut = autosaves.flushForSignOut();
    await first.calls[0]?.fail();
    await signingOut;

    await autosaves.flushForSignOut();
    autosaves.open("user-b", second.save);
    await autosaves.flushForSignOut();

    expect(first.calls).toHaveLength(1);
    expect(second.calls).toHaveLength(0);
    expect(autosaves.open("user-a", first.save).getSnapshot().bodies[DAY]).toBe("Private");
  });

  it("waits for flushed saves before a session ends", async () => {
    const { calls, save } = controlledSaves();
    const autosaves = new ReflectionAutosaves();
    autosaves.open("user-a", save).edit(DAY, "Before signing out");
    let done = false;
    const flushing = autosaves.flushForSignOut().then(() => {
      done = true;
    });
    await Bun.sleep(0);
    expect(done).toBe(false);

    await calls[0]?.succeed();
    await flushing;
    expect(calls[0]?.body).toBe("Before signing out");
  });
});
