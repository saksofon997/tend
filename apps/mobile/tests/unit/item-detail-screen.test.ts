import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { calendarDateString } from "@tend/domain";
import { createElement } from "react";
import { type ReactTestRenderer, act, create } from "react-test-renderer";
import { setLocale, t } from "../../src/i18n";
import { ItemDetailScreen } from "../../src/screens/item-detail-screen";
import { ApiError } from "../../src/services/apiError";
import type { TendApi } from "../../src/services/tendApi";
import type { ItemResponse } from "../../src/types";
import { alertCalls } from "../helpers/nativeModuleMocks";

const today = calendarDateString(new Date(), "UTC");
const item = {
  id: "item-1",
  name: "Water plants",
  type: "want",
  rhythmDays: 3,
  lifeArea: null,
  status: "fresh",
  daysSinceLastTended: 0,
} as ItemResponse;

let screen: ReactTestRenderer | undefined;

beforeEach(() => {
  Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
  alertCalls.length = 0;
});

afterEach(() => {
  act(() => screen?.unmount());
  screen = undefined;
  setLocale("en");
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});

async function openMarkedDay(removeItemDay: (itemId: string, date: string) => Promise<void>) {
  let tendedDates = [today];
  const api = {
    getItem: async () => ({
      item,
      recentEvents: [],
      regularity: {
        tendedDates,
        tendedDayCount: tendedDates.length,
        tendedDaysThisMonth: tendedDates.length,
        typicalGapDays: null,
      },
    }),
    getSettings: async () => ({ settings: { timezone: "UTC" } }),
    removeItemDay: async (itemId: string, date: string) => {
      await removeItemDay(itemId, date);
      tendedDates = tendedDates.filter((tended) => tended !== date);
    },
  } as unknown as TendApi;

  await act(async () => {
    screen = create(
      createElement(ItemDetailScreen, {
        api,
        item,
        onClose() {},
        onEdit() {},
        onChanged() {},
      }),
    );
  });
}

function removeButtons() {
  const label = t("items.detail.calendar.removeDay");
  return (screen as ReactTestRenderer).root.findAll(
    (node) =>
      String(node.type) === "Pressable" &&
      node.findAll((child) => String(child.type) === "Text" && child.props.children === label)
        .length > 0,
  );
}

async function confirmRemoval() {
  act(() => removeButtons()[0]?.props.onPress());
  const confirm = alertCalls[0]?.buttons?.find(
    (button) => button.text === t("items.detail.calendar.removeDay"),
  );
  await act(async () => confirm?.onPress?.());
}

function alerts() {
  return (screen as ReactTestRenderer).root
    .findAll((node) => String(node.type) === "Text" && node.props.accessibilityRole === "alert")
    .map((node) => node.props.children);
}

describe("ItemDetailScreen day removal", () => {
  it("removes a marked day that the recent events leave out", async () => {
    const removed: string[][] = [];
    await openMarkedDay(async (itemId, date) => {
      removed.push([itemId, date]);
    });

    await confirmRemoval();

    expect(alertCalls[0]?.title).toBe(t("items.detail.calendar.confirmRemoveDay.title"));
    expect(removed).toEqual([["item-1", today]]);
    expect(removeButtons()).toHaveLength(0);
    expect(alerts()).toEqual([]);
  });

  it("explains a failed removal in the chosen language and keeps the marker", async () => {
    setLocale("sr");
    await openMarkedDay(async () => {
      throw new ApiError("Something went wrong", 500);
    });

    await confirmRemoval();

    expect(alerts()).toEqual(["Nije moguće ukloniti ovaj dan. Pokušaj ponovo."]);
    expect(removeButtons()).toHaveLength(1);
  });
});
