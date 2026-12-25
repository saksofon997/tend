import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import type { AvailabilityWindowResponse, UserResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import { alertButtons, constantsState } from "../helpers/nativeModuleMocks";

import { setLocale } from "@i18n";
import { type ReactTestInstance, type ReactTestRenderer, act, create } from "react-test-renderer";

const { AuthedApp } = await import("../../App");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let app: ReactTestRenderer;

function button(label: string): ReactTestInstance | undefined {
  return app.root.findAll(
    (node) =>
      ["Pressable", "TouchableOpacity"].includes(node.type as unknown as string) &&
      (node.props.accessibilityLabel === label ||
        node.findAll(
          (child) => (child.type as unknown) === "Text" && child.children.join("") === label,
        ).length > 0),
  )[0];
}

async function tap(label: string) {
  const target = button(label);
  if (!target) {
    throw new Error(`No button labelled "${label}"`);
  }
  if (target.props.disabled) {
    return;
  }
  await act(async () => {
    target.props.onPress();
  });
}

beforeEach(() => {
  setLocale("en");
  constantsState.appOwnership = "expo";
});
afterEach(async () => {
  await act(async () => app.unmount());
  constantsState.appOwnership = "standalone";
});

describe("bottom tabs during an availability save", () => {
  it("keeps the edited schedule and its error on screen when a delayed save fails", async () => {
    let failSave = () => {};
    const api = {
      baseUrl: "https://tend.test",
      listItems: async () => ({ items: [] }),
      listReminders: async () => ({ reminders: [], surfaceNow: [] }),
      getSettings: async () => ({ settings: { timezone: "UTC" } }),
      listAvailability: async () => ({
        windows: [
          { id: "mon", dayOfWeek: 1, startTime: "18:00", endTime: "20:00" },
        ] as AvailabilityWindowResponse[],
      }),
      saveAvailability: () =>
        new Promise((_resolve, reject) => {
          failSave = () => reject(new Error("Network request failed"));
        }),
    } as unknown as TendApi;

    await act(async () => {
      app = create(
        <AuthedApp
          api={api}
          locale="en"
          onLocaleChange={() => undefined}
          onSignedOut={() => undefined}
          user={{ displayName: "Test", email: "test@tend.test" } as UserResponse}
        />,
      );
    });
    await tap("Settings");
    await tap("Set availability");
    const friday = app.root.findAll(
      (node) =>
        (node.type as unknown) === "TouchableOpacity" &&
        String(node.props.accessibilityLabel).startsWith("Friday, "),
    )[0];
    await act(async () => friday?.props.onPress());
    await tap("Add window, Friday");
    await tap("Save availability");

    for (const tab of ["Home", "Reflections", "Check In", "Settings"]) {
      expect(button(tab)?.props.disabled).toBe(true);
      await tap(tab);
    }
    expect(button("Saving…")).toBeDefined();

    await act(async () => failSave());

    expect(button("Save availability")?.props.disabled).toBe(false);
    expect(
      app.root.findAll((node) => node.props.accessibilityLabel === "Remove window"),
    ).not.toHaveLength(0);
    expect(app.root.findAll((node) => node.props.accessibilityRole === "alert")).not.toHaveLength(
      0,
    );

    await tap("Home");
    expect(button("Save availability")).toBeDefined();
    await act(async () => alertButtons.find(({ text }) => text === "Discard changes")?.onPress?.());
    expect(button("Save availability")).toBeUndefined();
  });
});
