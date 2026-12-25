import { describe, expect, it } from "bun:test";
import "../helpers/nativeModuleMocks";
import { type CheckInState, createCheckInLoader, selectCheckIn } from "@hooks/useCheckIn";
import type { CheckInPeriod, CheckInSummary } from "@tend/domain";

function summaryFor(totalTends: number) {
  return { totalTends } as CheckInSummary;
}

function harness() {
  let state: CheckInState = {
    period: "week",
    summary: null,
    error: null,
    loading: true,
    refreshing: false,
  };
  const requests: Array<{
    resolve: (totalTends: number) => void;
    reject: (error: Error) => void;
  }> = [];
  const api = {
    listCheckIn: (_period?: CheckInPeriod) =>
      new Promise<{ summary: CheckInSummary }>((resolve, reject) => {
        requests.push({
          resolve: (totalTends) => resolve({ summary: summaryFor(totalTends) }),
          reject,
        });
      }),
  };
  const loader = createCheckInLoader((update) => {
    state = update(state);
  });

  return {
    cancel: loader.cancel,
    load: (period: CheckInPeriod, refreshing?: boolean) => loader.load(api, period, refreshing),
    request: (index: number) => {
      const request = requests[index];
      if (!request) {
        throw new Error(`No request ${index}`);
      }
      return request;
    },
    shown: (period: CheckInPeriod) => selectCheckIn(state, period),
  };
}

const pending = { summary: null, error: null, loading: true, refreshing: false };
const ready = (totalTends: number) => ({
  summary: summaryFor(totalTends),
  error: null,
  loading: false,
  refreshing: false,
});

describe("check-in loading", () => {
  it("does not show Week figures under Month when Week returns last", async () => {
    const { load, request, shown } = harness();
    const week = load("week");
    const month = load("month");

    request(1).resolve(30);
    await month;
    request(0).resolve(7);
    await week;

    expect(shown("month")).toMatchObject(ready(30));
  });

  it("stays loading when Week returns before Month", async () => {
    const { load, request, shown } = harness();
    const week = load("week");
    const month = load("month");

    request(0).resolve(7);
    await week;

    expect(shown("month")).toMatchObject(pending);

    request(1).resolve(30);
    await month;

    expect(shown("month")).toMatchObject(ready(30));
  });

  it("is loading as soon as another period is selected", async () => {
    const { load, request, shown } = harness();
    const week = load("week");
    request(0).resolve(7);
    await week;

    expect(shown("month")).toMatchObject(pending);
  });

  it("does not show the failure of an older period", async () => {
    const { load, request, shown } = harness();
    const week = load("week");
    const month = load("month");

    request(1).resolve(30);
    await month;
    request(0).reject(new Error("offline"));
    await week;

    expect(shown("month")).toMatchObject(ready(30));
  });

  it("shows the failure of the selected period without the previous figures", async () => {
    const { load, request, shown } = harness();
    const week = load("week");
    request(0).resolve(7);
    await week;

    const month = load("month");
    request(1).reject(new Error("offline"));
    await month;

    expect(shown("month")).toMatchObject({ summary: null, error: "offline", loading: false });
  });

  it("does not carry an error over to another period", async () => {
    const { load, request, shown } = harness();
    const week = load("week");
    request(0).reject(new Error("offline"));
    await week;

    expect(shown("month")).toMatchObject(pending);
  });

  it("keeps the figures while refreshing the same period, even if it fails", async () => {
    const { load, request, shown } = harness();
    const week = load("week");
    request(0).resolve(7);
    await week;

    const refresh = load("week", true);

    expect(shown("week")).toMatchObject({ ...ready(7), refreshing: true });

    request(1).reject(new Error("offline"));
    await refresh;

    expect(shown("week")).toMatchObject({ ...ready(7), error: "offline" });
  });

  it("stops the refresh indicator when the period changes mid-refresh", async () => {
    const { load, request, shown } = harness();
    const refresh = load("week", true);
    const month = load("month");

    request(0).resolve(7);
    await refresh;

    expect(shown("month")).toMatchObject(pending);

    request(1).resolve(30);
    await month;

    expect(shown("month")).toMatchObject(ready(30));
  });

  it("writes nothing after the request is cancelled", async () => {
    const { cancel, load, request, shown } = harness();
    const week = load("week");

    cancel();
    request(0).resolve(7);
    await week;

    expect(shown("week")).toMatchObject(pending);
  });
});
