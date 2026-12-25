import { describe, expect, it } from "bun:test";
import "../helpers/nativeModuleMocks";
import { reflectionAutosaveFor, saveReflectionsOnLeave } from "@utils/reflectionAutosave";
import type { AppStateStatic, AppStateStatus } from "react-native";

const DAY = "2026-09-20";

function openReflections(userId: string) {
  const stored = new Map<string, string>();
  const connection = { online: true };
  const listeners = new Set<(state: AppStateStatus) => void>();
  const api = {
    saveReflection: async (_userId: string, entryDate: string, body: string) => {
      if (!connection.online) {
        throw new Error("offline");
      }
      stored.set(entryDate, body);
      return { entry: null };
    },
  };
  const appState = {
    addEventListener: (_type: string, listener: (state: AppStateStatus) => void) => {
      listeners.add(listener);
      return { remove: () => listeners.delete(listener) };
    },
  } as unknown as AppStateStatic;
  const autosave = reflectionAutosaveFor(userId, api);

  return {
    autosave,
    connection,
    leave: saveReflectionsOnLeave(autosave, appState),
    listeners,
    reopen: () => reflectionAutosaveFor(userId, api),
    setAppState: (state: AppStateStatus) => {
      for (const listener of listeners) {
        listener(state);
      }
    },
    stored,
  };
}

describe("leaving reflections before autosave runs", () => {
  it("keeps the last sentence when the tab changes within the autosave delay", async () => {
    const { autosave, leave, listeners, reopen, stored } = openReflections("tab-change");
    autosave.edit(DAY, "One last sentence.");
    leave();
    await autosave.settled();

    expect(stored.get(DAY)).toBe("One last sentence.");
    expect(reopen().getSnapshot().bodies[DAY]).toBe("One last sentence.");
    expect(listeners.size).toBe(0);
  });

  it("saves when the app goes to the background", async () => {
    const { autosave, leave, setAppState, stored } = openReflections("background");
    autosave.edit(DAY, "Before the call");
    setAppState("background");
    await autosave.settled();

    expect(stored.get(DAY)).toBe("Before the call");
    leave();
  });

  it("keeps a failed draft across tabs and saves it when reflections reopen", async () => {
    const first = openReflections("offline");
    first.connection.online = false;
    first.autosave.edit(DAY, "Written offline");
    first.leave();
    await first.autosave.settled();

    const reopened = first.reopen();
    expect(reopened.getSnapshot()).toMatchObject({
      bodies: { [DAY]: "Written offline" },
      saveState: "error",
    });

    first.connection.online = true;
    reopened.resume();
    await reopened.settled();
    expect(first.stored.get(DAY)).toBe("Written offline");
  });

  it("retries a failed draft when the app returns to the foreground", async () => {
    const { autosave, connection, leave, setAppState, stored } = openReflections("foreground");
    connection.online = false;
    autosave.edit(DAY, "Still here");
    setAppState("background");
    await autosave.settled();
    expect(stored.has(DAY)).toBe(false);

    connection.online = true;
    setAppState("active");
    await autosave.settled();
    expect(stored.get(DAY)).toBe("Still here");
    leave();
  });
});
