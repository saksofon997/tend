import { afterEach, beforeEach, describe, expect, it, setSystemTime } from "bun:test";
import { createElement } from "react";
import { type ReactTestRenderer, act, create } from "react-test-renderer";
import { MONTH_SLIDE_MS, SELECTION_RING_MS } from "../../src/components/calendar-motion";
import { setLocale, t } from "../../src/i18n";
import { ItemDetailScreen } from "../../src/screens/item-detail-screen";
import type { TendApi } from "../../src/services/tendApi";
import type { ItemResponse } from "../../src/types";
import { formatDisplayDate } from "../../src/utils/dates";
import { alertCalls, reduceMotionState, timingCalls } from "../helpers/nativeModuleMocks";

const today = "2026-07-15";
const item = {
  id: "item-1",
  name: "Water plants",
  type: "want",
  rhythmDays: 3,
  lifeArea: null,
  status: "fresh",
  daysSinceLastTended: 0,
} as ItemResponse;

let screen: ReactTestRenderer;

beforeEach(() => {
  setSystemTime(new Date(`${today}T12:00:00Z`));
  Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
  alertCalls.length = 0;
  timingCalls.length = 0;
  reduceMotionState.enabled = false;
});

afterEach(() => {
  act(() => screen.unmount());
  setSystemTime();
  setLocale("en");
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});

async function openDetail(deleteActivity: () => Promise<void> = async () => {}) {
  let removed = false;
  const api = {
    getItem: async () => ({
      item,
      recentEvents: removed ? [] : [{ id: "event-1", tendedAt: `${today}T12:00:00Z` }],
      regularity: {
        tendedDates: removed ? [] : [today],
        tendedDayCount: removed ? 0 : 1,
        tendedDaysThisMonth: removed ? 0 : 1,
        typicalGapDays: null,
      },
    }),
    getSettings: async () => ({ settings: { timezone: "UTC" } }),
    deleteActivity: async () => {
      await deleteActivity();
      removed = true;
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

function pressables() {
  return screen.root.findAll((node) => String(node.type) === "Pressable");
}

function press(label: string) {
  const button = pressables().find((node) => node.props.accessibilityLabel === label);
  act(() => button?.props.onPress());
}

function day(date: string) {
  return pressables().find((node) =>
    String(node.props.accessibilityLabel).startsWith(formatDisplayDate(date)),
  );
}

function tapDay(date: string) {
  act(() => day(date)?.props.onPress());
}

function ringedDays() {
  return pressables().filter((node) => node.props.accessibilityState?.selected);
}

function monthSlides() {
  return screen.root
    .findAll((node) => String(node.type) === "Animated.View")
    .map((node) => Object.assign({}, ...[node.props.style].flat()))
    .filter((style) => style.transform?.[0].translateX);
}

function slideOffsets() {
  return monthSlides().map((style) => style.transform[0].translateX.outputRange[0]);
}

function runningDurations() {
  return timingCalls.filter((call) => !call.stopped).map((call) => call.duration);
}

async function removeToday() {
  const label = t("items.detail.calendar.removeDate", { date: formatDisplayDate(today) });
  const button = pressables().find(
    (node) =>
      node.findAll((child) => String(child.type) === "Text" && child.props.children === label)
        .length > 0,
  );
  act(() => button?.props.onPress());
  await act(async () => alertCalls[0]?.buttons?.at(-1)?.onPress?.());
}

describe("calendar motion", () => {
  it("opens without moving anything", async () => {
    await openDetail();

    expect(timingCalls).toHaveLength(0);
  });

  it("brings the heading and grid in from the direction of travel", async () => {
    await openDetail();

    press(t("calendar.nextMonth"));
    expect(slideOffsets()).toEqual([24, 24]);
    expect(runningDurations()).toEqual([MONTH_SLIDE_MS, MONTH_SLIDE_MS]);

    press(t("calendar.previousMonth"));
    expect(slideOffsets()).toEqual([-24, -24]);
  });

  it("drops the unfinished slide when months are changed quickly", async () => {
    await openDetail();

    press(t("calendar.nextMonth"));
    press(t("calendar.nextMonth"));
    press(t("calendar.nextMonth"));

    expect(timingCalls).toHaveLength(6);
    expect(runningDurations()).toHaveLength(2);
    expect(day("2026-10-01")).toBeDefined();
  });

  it("shows every day of five and six week months", async () => {
    await openDetail();

    press(t("calendar.nextMonth"));
    expect(day("2026-08-31")).toBeDefined();
    press(t("calendar.nextMonth"));
    expect(day("2026-09-30")).toBeDefined();
  });

  it("slides back toward today from a later month and selects it", async () => {
    await openDetail();
    press(t("calendar.nextMonth"));

    const todayButton = pressables().find(
      (node) =>
        node.findAll(
          (child) => String(child.type) === "Text" && child.props.children === t("calendar.today"),
        ).length,
    );
    act(() => todayButton?.props.onPress());

    expect(slideOffsets()).toEqual([-24, -24]);
    expect(ringedDays()).toEqual([day(today)]);
  });

  it("eases the ring onto a tapped day and keeps the ring on that date", async () => {
    await openDetail();

    tapDay("2026-07-03");

    expect(runningDurations()).toEqual([SELECTION_RING_MS]);
    expect(ringedDays()).toEqual([day("2026-07-03")]);
  });

  it("shows final states at once with reduced motion", async () => {
    reduceMotionState.enabled = true;
    await openDetail();

    press(t("calendar.nextMonth"));
    tapDay("2026-08-03");

    expect(timingCalls).toHaveLength(0);
    expect(monthSlides().map((style) => style.opacity.value)).toEqual([1, 1]);
  });

  it("finishes a slide when reduced motion is turned on midway", async () => {
    await openDetail();
    press(t("calendar.nextMonth"));

    act(() => {
      for (const listener of reduceMotionState.listeners) {
        listener(true);
      }
    });

    expect(runningDurations()).toEqual([]);
    expect(monthSlides().map((style) => style.opacity.value)).toEqual([1, 1]);
  });

  it("keeps the tend marker when removal fails", async () => {
    await openDetail(async () => {
      throw new Error("offline");
    });

    await removeToday();

    expect(day(today)?.props.accessibilityLabel).toContain(t("items.detail.calendar.tended"));
  });

  it("clears the tend marker once removal succeeds", async () => {
    await openDetail();

    await removeToday();

    expect(day(today)?.props.accessibilityLabel).not.toContain(t("items.detail.calendar.tended"));
  });
});
