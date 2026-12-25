import { describe, expect, it } from "bun:test";
import {
  daysWithInvalidIntervals,
  isIntervalValid,
  saveBarState,
  summarizeDayHours,
} from "../../src/utils/availabilityDays";

const clean = {
  error: null,
  hasChanges: false,
  hasInvalidIntervals: false,
  saving: false,
  success: false,
};

describe("availability intervals", () => {
  it("accepts an end after the start", () => {
    expect(isIntervalValid({ startTime: "09:00", endTime: "09:30" })).toBe(true);
  });

  it("rejects an end at or before the start", () => {
    expect(isIntervalValid({ startTime: "18:00", endTime: "18:00" })).toBe(false);
    expect(isIntervalValid({ startTime: "23:30", endTime: "20:00" })).toBe(false);
  });

  it("names each affected day once", () => {
    expect(
      daysWithInvalidIntervals([
        { dayOfWeek: 1, startTime: "23:30", endTime: "20:00" },
        { dayOfWeek: 1, startTime: "12:00", endTime: "10:00" },
        { dayOfWeek: 2, startTime: "09:00", endTime: "10:00" },
      ]),
    ).toEqual([1]);
  });
});

describe("summarizeDayHours", () => {
  it("lists several windows in order of start time", () => {
    expect(
      summarizeDayHours([
        { startTime: "18:00", endTime: "20:00" },
        { startTime: "09:00", endTime: "11:00" },
      ]),
    ).toBe("09:00–11:00, 18:00–20:00");
  });

  it("is empty for a day without windows", () => {
    expect(summarizeDayHours([])).toBe("");
  });
});

describe("saveBarState", () => {
  it("stays hidden while nothing has changed", () => {
    expect(saveBarState(clean).visible).toBe(false);
  });

  it("offers Save while dirty", () => {
    expect(saveBarState({ ...clean, hasChanges: true })).toEqual({
      visible: true,
      showAction: true,
      canSave: true,
      message: null,
    });
  });

  it("keeps Save in reach but disabled while saving", () => {
    const state = saveBarState({ ...clean, hasChanges: true, saving: true });
    expect(state.showAction).toBe(true);
    expect(state.canSave).toBe(false);
  });

  it("blocks Save and explains an invalid interval", () => {
    const state = saveBarState({ ...clean, hasChanges: true, hasInvalidIntervals: true });
    expect(state.canSave).toBe(false);
    expect(state.message).toBe("invalid");
  });

  it("shows a failed save next to a retry", () => {
    const state = saveBarState({ ...clean, hasChanges: true, error: "Nope" });
    expect(state.canSave).toBe(true);
    expect(state.message).toBe("error");
  });

  it("shows the saved result after the changes are gone", () => {
    expect(saveBarState({ ...clean, success: true })).toEqual({
      visible: true,
      showAction: false,
      canSave: false,
      message: "saved",
    });
  });
});
