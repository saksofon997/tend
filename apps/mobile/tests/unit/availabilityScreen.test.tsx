import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import type { AvailabilityWindowResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import type { AvailabilityWindow } from "@tend/domain";
import { type ReactTestInstance, type ReactTestRenderer, act, create } from "react-test-renderer";
import { hardwareBackHandlers, windowDimensions } from "../helpers/nativeModuleMocks";

import { setLocale, t } from "@i18n";
import { AvailabilityScreen } from "@screens/availability-screen";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const savedHours = [
  { id: "mon", dayOfWeek: 1, startTime: "18:00", endTime: "20:00" },
  { id: "wed", dayOfWeek: 3, startTime: "09:00", endTime: "11:00" },
] as AvailabilityWindowResponse[];

function fakeServer(initial: AvailabilityWindowResponse[]) {
  const server = {
    schedule: initial,
    failLoads: false,
    failSaves: false,
    puts: [] as AvailabilityWindow[][],
    saveGate: null as Promise<void> | null,
  };
  const api = {
    listAvailability: async () => {
      if (server.failLoads) {
        throw new Error("Network request failed");
      }
      return { windows: server.schedule };
    },
    saveAvailability: async (windows: AvailabilityWindow[]) => {
      server.puts.push(windows);
      await server.saveGate;
      if (server.failSaves) {
        throw new Error("Network request failed");
      }
      server.schedule = windows.map((window, index) => ({
        ...window,
        id: `saved-${index}`,
      })) as AvailabilityWindowResponse[];
      return { windows: server.schedule };
    },
  } as unknown as TendApi;

  return { api, server };
}

let screen: ReactTestRenderer;

async function open(api: TendApi) {
  await act(async () => {
    screen = create(<AvailabilityScreen api={api} onBack={() => undefined} />);
  });
}

function texts(): string[] {
  return screen.root
    .findAll((node) => (node.type as unknown) === "Text")
    .map((node) => node.children.join(""));
}

function buttons(label: string): ReactTestInstance[] {
  return screen.root.findAll(
    (node) =>
      ["Pressable", "TouchableOpacity"].includes(node.type as unknown as string) &&
      (node.props.accessibilityLabel === label ||
        node.findAll(
          (child) => (child.type as unknown) === "Text" && child.children.join("") === label,
        ).length > 0),
  );
}

function button(label: string): ReactTestInstance {
  const [found] = buttons(label);
  if (!found) {
    throw new Error(`No button labelled "${label}"`);
  }
  return found;
}

async function press(label: string) {
  await act(async () => {
    button(label).props.onPress();
  });
}

beforeEach(() => {
  setLocale("en");
  Object.assign(windowDimensions, { fontScale: 1, width: 411 });
});

afterEach(async () => {
  await act(async () => screen.unmount());
});

describe("AvailabilityScreen loading", () => {
  for (const locale of ["en", "sr"] as const) {
    it(`offers only a retry after a failed load, leaving saved hours untouched (${locale})`, async () => {
      setLocale(locale);
      const { api, server } = fakeServer(savedHours);
      server.failLoads = true;

      await open(api);

      expect(texts()).toContain(t("availability.loadFailed.body"));
      expect(texts()).not.toContain(t("availability.day.monday"));
      expect(texts()).not.toContain(t("availability.empty.title"));
      expect(buttons(t("availability.save"))).toHaveLength(0);

      server.failLoads = false;
      await press(t("availability.loadFailed.retry"));

      expect(texts()).toEqual(expect.arrayContaining(["18:00", "20:00", "09:00", "11:00"]));
      expect(button(t("availability.save")).props.disabled).toBe(true);
      expect(server.puts).toEqual([]);
      expect(server.schedule).toBe(savedHours);
    });
  }

  it("stays on the retry message when the retry fails too", async () => {
    const { api, server } = fakeServer(savedHours);
    server.failLoads = true;
    await open(api);

    await press("Try again");

    expect(buttons("Try again")).toHaveLength(1);
    expect(buttons("Save availability")).toHaveLength(0);
  });

  it("shows an editable empty state when there are no saved hours", async () => {
    const { api, server } = fakeServer([]);
    await open(api);

    expect(texts()).toContain("No availability set yet");
    expect(buttons("Try again")).toHaveLength(0);

    await press("Add window, Tuesday");
    expect(texts()).not.toContain("No availability set yet");
    await press("Save availability");

    expect(server.puts).toEqual([[{ dayOfWeek: 2, startTime: "18:00", endTime: "20:00" }]]);
  });
});

describe("AvailabilityScreen saving", () => {
  it("locks editing and leaving until a delayed save finishes", async () => {
    const { api, server } = fakeServer(savedHours);
    let finishSave = () => {};
    server.saveGate = new Promise((resolve) => {
      finishSave = resolve;
    });
    await open(api);
    await press("Add window, Friday");
    const saveBeforeRender = button("Save availability").props.onPress;
    await act(async () => {
      saveBeforeRender();
      saveBeforeRender();
    });

    for (const label of [
      "Back",
      "Add window, Friday",
      "Start time",
      "End time",
      "Remove window",
      "Saving…",
    ]) {
      expect(button(label).props.disabled).toBe(true);
    }
    expect([...hardwareBackHandlers].map((handler) => handler())).toEqual([true]);

    await press("Add window, Sunday");
    await press("Remove window");
    expect(buttons("Remove window")).toHaveLength(3);

    await act(async () => finishSave());

    expect(server.puts).toHaveLength(1);
    expect(server.schedule).toHaveLength(3);
    expect(buttons("Remove window")).toHaveLength(3);
    expect(texts()).toContain("Availability saved.");
    expect(button("Add window, Friday").props.disabled).toBe(false);
    expect(hardwareBackHandlers.size).toBe(0);
  });

  it("keeps edits and allows another try when a save fails", async () => {
    const { api, server } = fakeServer(savedHours);
    server.failSaves = true;
    await open(api);
    await press("Add window, Friday");
    await press("Save availability");

    expect(texts()).toContain("Could not save availability.");
    expect(buttons("Remove window")).toHaveLength(3);
    expect(server.schedule).toBe(savedHours);

    server.failSaves = false;
    await press("Save availability");
    expect(server.schedule).toHaveLength(3);
  });
});

describe("AvailabilityScreen layout", () => {
  function fieldsShareRow() {
    let row = button("Start time").parent;
    while (row && (row.type as unknown) !== "View") {
      row = row.parent;
    }
    const rowParent = row?.parent;
    let container = rowParent;
    while (container && (container.type as unknown) !== "View") {
      container = container.parent;
    }
    return (
      (container?.findAll((node) => node.props.accessibilityLabel === "End time").length ?? 0) > 0
    );
  }

  it("keeps both times on one row at normal text size", async () => {
    await open(fakeServer(savedHours).api);
    expect(fieldsShareRow()).toBe(true);
  });

  it("stacks the times on a compact screen with enlarged text", async () => {
    Object.assign(windowDimensions, { fontScale: 2, width: 360 });
    await open(fakeServer(savedHours).api);
    expect(fieldsShareRow()).toBe(false);
  });
});
