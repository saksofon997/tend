import { describe, expect, it } from "bun:test";
import "../helpers/nativeModuleMocks";
import { createCheckInLoader, selectCheckIn } from "@hooks/useCheckIn";
import type { CheckInState } from "@hooks/useCheckIn";
import type { CheckInPeriod, CheckInSummary } from "@tend/domain";
import { checkInResultView } from "@utils/checkInResult";

describe("check-in result area", () => {
  it("shows the skeleton only before anything has been measured", () => {
    expect(checkInResultView(true, false, null)).toBe("skeleton");
    expect(checkInResultView(true, false, 640)).toBe("reserved");
  });

  it("never renders figures while loading", () => {
    expect(checkInResultView(true, true, null)).toBe("skeleton");
    expect(checkInResultView(true, true, 640)).toBe("reserved");
  });

  it("releases the reserved space when a load fails", () => {
    expect(checkInResultView(false, false, 640)).toBe("empty");
  });

  it("stays reserved through rapid taps until the selected period is ready", async () => {
    let state: CheckInState = {
      period: "week",
      summary: null,
      error: null,
      loading: true,
      refreshing: false,
    };
    const resolvers: Array<() => void> = [];
    const api = {
      listCheckIn: (_period?: CheckInPeriod) =>
        new Promise<{ summary: CheckInSummary }>((resolve) => {
          resolvers.push(() => resolve({ summary: {} as CheckInSummary }));
        }),
    };
    const loader = createCheckInLoader((update) => {
      state = update(state);
    });
    const view = (period: CheckInPeriod) => {
      const { loading, summary } = selectCheckIn(state, period);
      return checkInResultView(loading, summary !== null, 640);
    };

    const loads = (["month", "ninety", "all", "month"] as const).map((period) =>
      loader.load(api, period),
    );
    for (const resolve of resolvers.slice(0, -1)) {
      resolve();
    }
    await Promise.all(loads.slice(0, -1));

    expect(view("month")).toBe("reserved");

    resolvers.at(-1)?.();
    await loads.at(-1);

    expect(view("month")).toBe("result");
  });
});
