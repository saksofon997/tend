import { describe, expect, it, mock } from "bun:test";
import { createElement } from "react";
import { act, create } from "react-test-renderer";
import type { CheckInPeriod, CheckInSummary } from "../../../../packages/domain/src";
import { createCheckInMemory, useCheckIn } from "../../src/hooks/useCheckIn";
import type { TendApi } from "../../src/services/tendApi";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function summaryFor(period: CheckInPeriod, totalTends = 1) {
  return { period, totalTends } as unknown as CheckInSummary;
}

function fakeApi(listCheckIn = async (period: CheckInPeriod) => summaryFor(period)) {
  const calls: CheckInPeriod[] = [];
  const api = {
    listCheckIn: async (period: CheckInPeriod) => {
      calls.push(period);
      return { period, summary: await listCheckIn(period) };
    },
  } as unknown as TendApi;
  return { api, calls };
}

async function mountCheckIn(api: TendApi, memory = createCheckInMemory()) {
  const result = {} as { current: ReturnType<typeof useCheckIn> };
  const scrollTo = mock((_options: { y: number; animated: boolean }) => undefined);
  function Screen({ revision }: { revision: number }) {
    result.current = useCheckIn(api, memory, revision);
    Object.assign(result.current.scrollRef, { current: { scrollTo } });
    return null;
  }
  let renderer!: ReturnType<typeof create>;
  await act(async () => {
    renderer = create(createElement(Screen, { revision: 0 }));
  });
  return {
    result,
    scrollTo,
    editHistory: () => act(async () => renderer.update(createElement(Screen, { revision: 1 }))),
    leave: () => act(async () => renderer.unmount()),
  };
}

function scrolledTo(y: number) {
  return { nativeEvent: { contentOffset: { x: 0, y } } } as never;
}

describe("useCheckIn", () => {
  it("keeps the chosen period and summary after leaving and returning", async () => {
    const memory = createCheckInMemory();
    const { api, calls } = fakeApi();
    const first = await mountCheckIn(api, memory);
    await act(async () => first.result.current.selectPeriod("month"));
    await first.leave();

    const second = await mountCheckIn(api, memory);

    expect(second.result.current.period).toBe("month");
    expect(second.result.current.summary).toEqual(summaryFor("month"));
    expect(calls).toEqual(["week", "month", "month"]);
  });

  it("restores the scroll position once on return", async () => {
    const memory = createCheckInMemory();
    const { api } = fakeApi();
    const first = await mountCheckIn(api, memory);
    first.result.current.scrollHandlers.onScroll(scrolledTo(320));
    await first.leave();

    const second = await mountCheckIn(api, memory);
    second.result.current.scrollHandlers.onContentSizeChange();
    second.result.current.scrollHandlers.onContentSizeChange();

    expect(second.scrollTo.mock.calls).toEqual([[{ y: 320, animated: false }]]);
  });

  it("does not pull the screen back after the person starts scrolling", async () => {
    const memory = { ...createCheckInMemory(), scrollY: 320 };
    const screen = await mountCheckIn(fakeApi().api, memory);

    screen.result.current.scrollHandlers.onScrollBeginDrag();
    screen.result.current.scrollHandlers.onContentSizeChange();

    expect(screen.scrollTo).not.toHaveBeenCalled();
  });

  it("reloads the chosen period when history changes", async () => {
    let totalTends = 2;
    const { api, calls } = fakeApi(async (period) => summaryFor(period, totalTends));
    const screen = await mountCheckIn(api, { ...createCheckInMemory(), period: "ninety" });
    totalTends = 1;

    await screen.editHistory();

    expect(calls).toEqual(["ninety", "ninety"]);
    expect(screen.result.current.summary).toEqual(summaryFor("ninety", 1));
  });

  it("ignores a slower response for a period that is no longer chosen", async () => {
    let finishWeek = (_summary: CheckInSummary) => {};
    const { api } = fakeApi((period) =>
      period === "week"
        ? new Promise((resolve) => {
            finishWeek = resolve;
          })
        : Promise.resolve(summaryFor(period)),
    );
    const screen = await mountCheckIn(api);
    await act(async () => screen.result.current.selectPeriod("month"));

    await act(async () => finishWeek(summaryFor("week")));

    expect(screen.result.current.summary).toEqual(summaryFor("month"));
  });
});
