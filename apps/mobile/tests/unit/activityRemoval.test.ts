import { describe, expect, it } from "bun:test";
import type { AlertButton, AlertOptions } from "react-native";
import { confirmActivityRemoval, focusTargetAfterRemoval } from "../../src/utils/activityRemoval";

function setup(remove: (eventId: string) => Promise<void> = async () => undefined) {
  const alerts: Array<{ message: string; buttons: AlertButton[]; options?: AlertOptions }> = [];
  const focused: Array<string | null> = [];
  const removed: string[] = [];

  confirmActivityRemoval({
    eventId: "b",
    eventSummary: "Water plants, Jun 10",
    eventIds: ["a", "b", "c"],
    alert: (_title, message, buttons, options) => alerts.push({ message, buttons, options }),
    remove: async (eventId) => {
      await remove(eventId);
      removed.push(eventId);
    },
    describeError: () => "Try again",
    restoreFocus: (eventId) => focused.push(eventId),
  });

  return { alerts, focused, removed };
}

describe("focusTargetAfterRemoval", () => {
  it("prefers the following event, then the previous one", () => {
    expect(focusTargetAfterRemoval(["a", "b", "c"], "b")).toBe("c");
    expect(focusTargetAfterRemoval(["a", "b", "c"], "c")).toBe("b");
  });

  it("has no target when the list becomes empty or the event is unknown", () => {
    expect(focusTargetAfterRemoval(["a"], "a")).toBeNull();
    expect(focusTargetAfterRemoval(["a"], "z")).toBeNull();
  });
});

describe("confirmActivityRemoval", () => {
  it("names the event and waits for confirmation", () => {
    const { alerts, removed } = setup();

    expect(alerts[0].message).toStartWith("Water plants, Jun 10");
    expect(removed).toEqual([]);
  });

  it("returns focus to the event when cancelled or dismissed", () => {
    const { alerts, focused, removed } = setup();

    alerts[0].buttons[0].onPress?.();
    alerts[0].options?.onDismiss?.();

    expect(focused).toEqual(["b", "b"]);
    expect(removed).toEqual([]);
  });

  it("removes the event and moves focus to its neighbor", async () => {
    const { alerts, focused, removed } = setup();

    await alerts[0].buttons[1].onPress?.();

    expect(removed).toEqual(["b"]);
    expect(focused).toEqual(["c"]);
  });

  it("returns focus to the event after a failed removal is acknowledged", async () => {
    const { alerts, focused } = setup(async () => {
      throw new Error("offline");
    });

    await alerts[0].buttons[1].onPress?.();
    expect(alerts[1].message).toBe("Try again");
    expect(focused).toEqual([]);

    alerts[1].buttons[0].onPress?.();
    expect(focused).toEqual(["b"]);
  });
});
