import { describe, expect, it } from "bun:test";
import {
  type TimeZoneDraftAction,
  emptyTimeZoneDraft,
  timeZoneDraftReducer,
} from "../../src/utils/timeZoneDraft";

function apply(...actions: TimeZoneDraftAction[]) {
  return actions.reduce(timeZoneDraftReducer, emptyTimeZoneDraft);
}

describe("timeZoneDraftReducer", () => {
  it("keeps a selection made before the saved zone finished loading", () => {
    expect(
      apply(
        { type: "picked", timezone: "Asia/Tokyo" },
        { type: "loaded", timezone: "Europe/Paris" },
      ),
    ).toEqual({ saved: "Europe/Paris", draft: "Asia/Tokyo" });
  });

  it("ignores a load that resolves after a save", () => {
    expect(
      apply(
        { type: "picked", timezone: "Asia/Tokyo" },
        { type: "saved", timezone: "Asia/Tokyo" },
        { type: "loaded", timezone: "Europe/Paris" },
      ),
    ).toEqual({ saved: "Asia/Tokyo", draft: null });
  });

  it("leaves the saved zone untouched until a save succeeds", () => {
    expect(
      apply(
        { type: "loaded", timezone: "Europe/Paris" },
        { type: "picked", timezone: "Asia/Tokyo" },
      ),
    ).toEqual({ saved: "Europe/Paris", draft: "Asia/Tokyo" });
  });
});
