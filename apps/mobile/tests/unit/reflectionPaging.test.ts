import { describe, expect, it } from "bun:test";
import { createPageGuard, planDateJump } from "../../src/utils/reflectionPaging";

const pages = ["2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25"];

function plan(toDate: string, options: { nextPages?: string[]; reduceMotion?: boolean } = {}) {
  return planDateJump({
    pages,
    nextPages: options.nextPages ?? pages,
    fromDate: "2026-12-25",
    toDate,
    reduceMotion: options.reduceMotion ?? false,
  });
}

describe("planDateJump", () => {
  it("slides the pager to a neighbouring page", () => {
    expect(plan("2026-12-24")).toEqual({ index: 2, slide: true, fade: false, remount: false });
  });

  it("fades to a distant page without passing the days between", () => {
    expect(plan("2026-12-22")).toEqual({ index: 0, slide: false, fade: true, remount: false });
  });

  it("rebuilds the pager on the target when an older day joins the notebook", () => {
    const nextPages = ["2026-03-01", ...pages];
    expect(plan("2026-03-01", { nextPages })).toEqual({
      index: 0,
      slide: false,
      fade: true,
      remount: true,
    });
  });

  it("goes straight to the day when motion is reduced", () => {
    for (const date of ["2026-12-24", "2026-12-22"]) {
      expect(plan(date, { reduceMotion: true })).toMatchObject({ slide: false, fade: false });
    }
  });
});

describe("createPageGuard", () => {
  it("accepts swipes when no jump is under way", () => {
    expect(createPageGuard().accepts(3)).toBe(true);
  });

  it("keeps the latest of several rapid jumps", () => {
    const guard = createPageGuard();
    guard.expect(2);
    guard.expect(0);
    expect(guard.accepts(2)).toBe(false);
    expect(guard.accepts(0)).toBe(true);
    expect(guard.accepts(1)).toBe(true);
  });

  it("hands control back as soon as the person drags", () => {
    const guard = createPageGuard();
    guard.expect(0);
    guard.release();
    expect(guard.accepts(1)).toBe(true);
  });
});
