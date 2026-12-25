import { describe, expect, it } from "bun:test";
import {
  type ActivityList,
  appendActivityPage,
  compareActivityEntries,
} from "../src/activity-list";

const NOON = "2026-06-10T12:00:00.000Z";
const filters = { q: "plants" };

function entry(id: string, tendedAt = NOON) {
  return { id, tendedAt };
}

function list(
  overrides: Partial<ActivityList<ReturnType<typeof entry>, typeof filters>> = {},
): ActivityList<ReturnType<typeof entry>, typeof filters> {
  return { entries: [entry("d"), entry("c")], nextCursor: "after-c", filters, ...overrides };
}

const ids = (entries: Array<{ id: string }>) => entries.map(({ id }) => id);

describe("compareActivityEntries", () => {
  it("orders newest first and breaks equal timestamps by highest id", () => {
    const entries = [entry("a"), entry("c"), entry("b", "2026-06-11T12:00:00.000Z"), entry("d")];
    expect(ids(entries.sort(compareActivityEntries))).toEqual(["b", "d", "c", "a"]);
    expect(compareActivityEntries(entry("a"), entry("a"))).toBe(0);
  });
});

describe("appendActivityPage", () => {
  it("adds the older page and moves the cursor on", () => {
    const current = list();
    const next = appendActivityPage(current, current, {
      entries: [entry("b"), entry("a")],
      nextCursor: null,
    });
    expect(ids(next.entries)).toEqual(["d", "c", "b", "a"]);
    expect(next.nextCursor).toBeNull();
  });

  it("does not repeat an event whose date was corrected into a later page", () => {
    const older = "2026-06-01T12:00:00.000Z";
    const requested = list();
    const current = list({ entries: [entry("c"), entry("d", older)] });
    const next = appendActivityPage(current, requested, {
      entries: [entry("b"), entry("d", older)],
      nextCursor: null,
    });
    expect(ids(next.entries)).toEqual(["c", "b", "d"]);
  });

  it("drops a page that arrives after the filters changed", () => {
    const current = list({ filters: { q: "rest" } });
    const page = { entries: [entry("b")], nextCursor: null };
    expect(appendActivityPage(current, list(), page)).toBe(current);
  });

  it("drops a page when the list already continued past it", () => {
    const current = list({ nextCursor: "after-b" });
    const page = { entries: [entry("b")], nextCursor: "after-b" };
    expect(appendActivityPage(current, list(), page)).toBe(current);
  });
});
