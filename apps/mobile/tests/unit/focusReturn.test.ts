import { afterEach, beforeEach, describe, expect, it, jest } from "bun:test";
import { FOCUS_RETURN_DELAY_MS, createFocusReturn } from "../../src/utils/focusReturn";

describe("focus return", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("focuses the trigger once after the picker has dismissed", () => {
    const focus = jest.fn();
    const focusReturn = createFocusReturn(focus);

    focusReturn.schedule();
    focusReturn.schedule();
    expect(focus).not.toHaveBeenCalled();

    jest.advanceTimersByTime(FOCUS_RETURN_DELAY_MS);
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it("does not focus a trigger that has unmounted", () => {
    const focus = jest.fn();
    const focusReturn = createFocusReturn(focus);

    focusReturn.schedule();
    focusReturn.cancel();
    jest.advanceTimersByTime(FOCUS_RETURN_DELAY_MS);

    expect(focus).not.toHaveBeenCalled();
  });
});
