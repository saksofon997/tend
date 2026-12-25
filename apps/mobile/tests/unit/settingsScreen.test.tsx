import { afterEach, beforeEach, describe, expect, it, jest } from "bun:test";
import type { UserResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import { type ReactTestInstance, type ReactTestRenderer, act, create } from "react-test-renderer";
import {
  accessibilityFocusCalls,
  alertCalls,
  constantsState,
  hardwareBackHandlers,
} from "../helpers/nativeModuleMocks";

import { type Locale, setLocale, t } from "@i18n";
import { SettingsScreen } from "@screens/settings-screen";
import { ACCESSIBILITY_FOCUS_DELAY_MS } from "@utils/accessibilityFocus";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const user = { displayName: "Mira", email: "mira@example.com" } as UserResponse;

function fakeApi(overrides: Record<string, unknown> = {}) {
  const calls: string[] = [];
  const api = {
    baseUrl: "https://tend.test",
    getSettings: async () => ({ settings: { timezone: "Europe/Paris" } }),
    saveSettings: async ({ timezone }: { timezone: string }) => {
      calls.push(`save ${timezone}`);
      return { settings: { timezone } };
    },
    resetTend: async () => {
      calls.push("reset");
    },
    logout: async () => {
      calls.push("logout");
    },
    ...overrides,
  } as unknown as TendApi;

  return { api, calls };
}

let screen: ReactTestRenderer;
let closeAvailability: () => void;
let signedOut: number;

async function open(api: TendApi, locale: Locale = "en") {
  setLocale(locale);
  signedOut = 0;
  await act(async () => {
    screen = create(
      <SettingsScreen
        api={api}
        locale={locale}
        onLocaleChange={() => undefined}
        onSignedOut={() => {
          signedOut += 1;
        }}
        renderAvailability={(onBack) => {
          closeAvailability = onBack;
          return "availability page";
        }}
        user={user}
      />,
      // Each host element stands in for its native view, so focus targets can be identified.
      { createNodeMock: (element) => element.props },
    );
  });
}

function texts(): string[] {
  return screen.root
    .findAll((node) => (node.type as unknown) === "Text")
    .map((node) => node.children.join(""));
}

function button(label: string): ReactTestInstance {
  const [found] = screen.root.findAll(
    (node) =>
      ["Pressable", "TouchableOpacity"].includes(node.type as unknown as string) &&
      (node.props.accessibilityLabel ??
        node
          .findAll((child) => (child.type as unknown) === "Text")
          .map((child) => child.children.join(""))[0]) === label,
  );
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

async function hardwareBack() {
  let consumed = false;
  await act(async () => {
    for (const handler of [...hardwareBackHandlers].reverse()) {
      if (handler()) {
        consumed = true;
        break;
      }
    }
  });
  return consumed;
}

function settledFocusLabel() {
  accessibilityFocusCalls.length = 0;
  jest.advanceTimersByTime(ACCESSIBILITY_FOCUS_DELAY_MS);
  return (accessibilityFocusCalls.at(-1) as { accessibilityLabel?: string } | undefined)
    ?.accessibilityLabel;
}

beforeEach(() => {
  jest.useFakeTimers();
  accessibilityFocusCalls.length = 0;
  alertCalls.length = 0;
});

afterEach(async () => {
  await act(async () => screen.unmount());
  jest.useRealTimers();
  setLocale("en");
  constantsState.appOwnership = "standalone";
});

describe("Settings menu", () => {
  for (const [locale, rows] of [
    ["en", ["Language, English", "Timezone, Europe/Paris", "Notifications, Off", "Availability"]],
    [
      "sr",
      ["Jezik, Srpski", "Vremenska zona, Europe/Paris", "Obaveštenja, Isključeno", "Dostupnost"],
    ],
  ] as const) {
    it(`shows the current values and reaches every setting from the menu (${locale})`, async () => {
      await open(fakeApi().api, locale);

      for (const row of rows) {
        expect(button(row)).toBeDefined();
      }
    });
  }

  it("groups account, preferences and reminders, with Sign out away from Reset", async () => {
    await open(fakeApi().api);

    const order = [
      t("settings.group.account"),
      t("settings.signOut"),
      t("settings.group.preferences"),
      t("settings.group.reminders"),
      t("settings.availability.title"),
      t("settings.reset.title"),
      t("settings.reset.button"),
    ].map((text) => texts().indexOf(text));

    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("explains a failed load under the timezone row instead of guessing a value", async () => {
    await open(
      fakeApi({
        getSettings: async () => {
          throw new Error("Network request failed");
        },
      }).api,
    );

    expect(button("Timezone")).toBeDefined();
    expect(texts()).toContain(t("errors.settings.load"));
  });

  it("signs out from the account group", async () => {
    const { api, calls } = fakeApi();
    await open(api);

    await press("Sign out");

    expect(calls).toEqual(["logout"]);
    expect(signedOut).toBe(1);
  });
});

describe("Settings pages", () => {
  for (const row of ["Language, English", "Timezone, Europe/Paris", "Notifications, Off"]) {
    it(`returns to the "${row}" row with the Settings link`, async () => {
      await open(fakeApi().api);
      await press(row);
      expect(texts()).not.toContain(t("settings.reset.title"));

      await press("Settings");

      expect(settledFocusLabel()).toBe(row);
    });
  }

  it("moves focus to the heading when a page opens", async () => {
    await open(fakeApi().api);
    await press("Notifications, Off");
    settledFocusLabel();

    expect(accessibilityFocusCalls).toEqual([
      expect.objectContaining({
        accessibilityRole: "header",
        children: t("settings.notifications.title"),
      }),
    ]);
  });

  it("returns to the Availability row after closing Availability", async () => {
    await open(fakeApi().api);
    await press("Availability");
    expect(screen.toJSON()).toBe("availability page" as never);

    await act(async () => closeAvailability());

    expect(settledFocusLabel()).toBe("Availability");
  });

  it("holds the focus request until TalkBack has settled on the new content", async () => {
    await open(fakeApi().api);
    await press("Language, English");
    await press("Settings");

    jest.advanceTimersByTime(ACCESSIBILITY_FOCUS_DELAY_MS - 1);
    expect(accessibilityFocusCalls).toHaveLength(0);
    jest.advanceTimersByTime(1);
    expect(accessibilityFocusCalls).toHaveLength(1);
  });

  it("uses Android Back to leave a page, then lets the menu pass it on", async () => {
    await open(fakeApi().api);
    await press("Notifications, Off");

    expect(await hardwareBack()).toBe(true);
    expect(settledFocusLabel()).toBe("Notifications, Off");
    expect(await hardwareBack()).toBe(false);
  });

  it("reopens the menu where it was scrolled", async () => {
    await open(fakeApi().api);
    const scroll = () => screen.root.find((node) => (node.type as unknown) === "ScrollView");
    await act(async () => {
      scroll().props.onScroll({ nativeEvent: { contentOffset: { x: 0, y: 240 } } });
    });

    await press("Availability");
    await act(async () => closeAvailability());

    expect(scroll().props.contentOffset).toEqual({ x: 0, y: 240 });
  });
});

describe("Timezone page", () => {
  async function choose(zone: string) {
    await press("Timezone, Europe/Paris");
    await press("Europe/Paris");
    await press(zone);
  }

  it("shows the new timezone in the menu once saved", async () => {
    const { api, calls } = fakeApi();
    await open(api);
    await choose("Asia/Tokyo");
    await press("Save timezone");

    expect(calls).toEqual(["save Asia/Tokyo"]);
    expect(texts()).toContain(t("settings.timezone.saved"));

    await press("Settings");
    expect(button("Timezone, Asia/Tokyo")).toBeDefined();
    expect(texts()).not.toContain(t("settings.timezone.saved"));
  });

  it("does not present an unsaved choice as the current timezone", async () => {
    await open(fakeApi().api);
    await choose("Asia/Tokyo");
    await press("Settings");

    expect(button("Timezone, Europe/Paris")).toBeDefined();
  });

  it("keeps the choice and explains a failed save on the page", async () => {
    await open(
      fakeApi({
        saveSettings: async () => {
          throw new Error("Network request failed");
        },
      }).api,
    );
    await choose("Asia/Tokyo");
    await press("Save timezone");

    expect(texts()).toContain(t("errors.settings.save"));
    expect(button("Asia/Tokyo")).toBeDefined();
  });

  it("shows a save that fails after leaving the page under the menu row", async () => {
    let fail: () => void = () => undefined;
    await open(
      fakeApi({
        saveSettings: () =>
          new Promise((_resolve, reject) => {
            fail = () => reject(new Error("Network request failed"));
          }),
      }).api,
    );
    await choose("Asia/Tokyo");
    await press("Save timezone");
    await press("Settings");
    await act(async () => fail());

    expect(texts()).toContain(t("errors.settings.save"));
    expect(button("Timezone, Europe/Paris")).toBeDefined();
  });
});

describe("Notifications page", () => {
  it("explains why reminders could not be turned on, then clears it on the way out", async () => {
    constantsState.appOwnership = "expo";
    await open(fakeApi().api);
    await press("Notifications, Off");
    const before = texts();
    await act(async () => {
      screen.root.findAll((node) => node.props.accessibilityRole === "radio")[0]?.props.onPress();
    });

    expect(texts().length).toBe(before.length + 1);

    await press("Settings");
    expect(button("Notifications, Off")).toBeDefined();
    expect(texts().some((text) => text.includes("Push notifications"))).toBe(false);
  });
});

describe("A result that lands while another page is open", () => {
  function deferredFailure() {
    let fail: () => void = () => undefined;
    const request = () =>
      new Promise((_resolve, reject) => {
        fail = () => reject(new Error("Network request failed"));
      });
    return { request, fail: () => act(async () => fail()) };
  }

  it("keeps a failed reset for the menu", async () => {
    const { request, fail } = deferredFailure();
    await open(fakeApi({ resetTend: request }).api);
    await press("Reset Tend");
    await act(async () => alertCalls[0]?.buttons[1]?.onPress?.());

    await press("Language, English");
    await fail();
    await press("Settings");

    expect(texts()).toContain(t("settings.reset.error"));
  });

  it("keeps a failed timezone save for the menu", async () => {
    const { request, fail } = deferredFailure();
    await open(fakeApi({ saveSettings: request }).api);
    await press("Timezone, Europe/Paris");
    await press("Save timezone");
    await press("Settings");

    await press("Language, English");
    await fail();
    await press("Settings");

    expect(texts()).toContain(t("errors.settings.save"));
  });

  it("keeps a failed notification registration for the menu", async () => {
    const { request, fail } = deferredFailure();
    await open(fakeApi({ savePushSubscription: request }).api);
    await press("Notifications, Off");
    await act(async () => {
      screen.root.findAll((node) => node.props.accessibilityRole === "radio")[0]?.props.onPress();
    });
    await press("Settings");

    await press("Language, English");
    await fail();
    await press("Settings");

    expect(texts()).toContain(t("errors.notifications.enable"));
  });
});

describe("Reset", () => {
  it("asks before resetting and does nothing on cancel", async () => {
    const { api, calls } = fakeApi();
    await open(api);
    await press("Reset Tend");

    expect(calls).toEqual([]);
    expect(alertCalls).toHaveLength(1);
    expect(alertCalls[0]?.title).toBe(t("settings.reset.confirmTitle"));
    expect(alertCalls[0]?.buttons.map(({ style }) => style)).toEqual(["cancel", "destructive"]);
    expect(alertCalls[0]?.buttons[0]?.onPress).toBeUndefined();
  });

  it("resets after confirmation and says so", async () => {
    const { api, calls } = fakeApi();
    await open(api);
    await press("Reset Tend");
    await act(async () => alertCalls[0]?.buttons[1]?.onPress?.());

    expect(calls).toEqual(["reset"]);
    expect(texts()).toContain(t("settings.reset.done"));
  });

  it("explains a failed reset beside the action", async () => {
    await open(
      fakeApi({
        resetTend: async () => {
          throw new Error("Network request failed");
        },
      }).api,
    );
    await press("Reset Tend");
    await act(async () => alertCalls[0]?.buttons[1]?.onPress?.());

    expect(texts()).toContain(t("settings.reset.error"));
  });
});
