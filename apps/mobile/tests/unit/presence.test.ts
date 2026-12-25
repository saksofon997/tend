import { describe, expect, it } from "bun:test";
import {
  type Presence,
  advancePresence,
  createPresence,
  settlePresence,
} from "../../src/utils/presence";

type Row = { id: string };

const rows = (...ids: string[]): Row[] => ids.map((id) => ({ id }));
const visible = { reduceMotion: false, rowsVisible: true };
const describeRows = (presence: Presence<Row>) =>
  presence.entries.map(
    ({ value, leaving, appear }) => `${value.id}${leaving ? "-" : ""}${appear ? "+" : ""}`,
  );
const start = (...ids: string[]) => createPresence(rows(...ids), null);

describe("advancePresence", () => {
  it("does not play an entrance for the rows it starts with", () => {
    expect(describeRows(start("a", "b"))).toEqual(["a", "b"]);
    expect(start("a").eased).toBe(false);
  });

  it("eases only the rows a filter change affects, in their old places", () => {
    const next = advancePresence(start("a", "b", "c"), rows("a", "c", "d"), "home", visible);

    expect(describeRows(next)).toEqual(["a", "b-", "c", "d+"]);
    expect(next.eased).toBe(true);
  });

  it("brings a leaving row back without replaying its entrance when interrupted", () => {
    const filtered = advancePresence(start("a", "b"), rows("a"), "home", visible);
    const restored = advancePresence(filtered, rows("a", "b"), null, visible);

    expect(describeRows(restored)).toEqual(["a", "b"]);
  });

  it("keeps rows leaving through an unrelated refresh", () => {
    const filtered = advancePresence(start("a", "b"), rows("a"), "home", visible);
    const refreshed = advancePresence(filtered, rows("a"), "home", visible);

    expect(describeRows(refreshed)).toEqual(["a", "b-"]);
    expect(refreshed.eased).toBe(true);
  });

  it("applies a data change with the same filter at once", () => {
    const next = advancePresence(start("a", "b"), rows("b", "c"), null, visible);

    expect(describeRows(next)).toEqual(["b", "c"]);
    expect(next.eased).toBe(false);
  });

  it("applies final rows immediately with reduced motion", () => {
    const next = advancePresence(start("a", "b"), rows("c"), "home", {
      ...visible,
      reduceMotion: true,
    });

    expect(describeRows(next)).toEqual(["c"]);
    expect(next.eased).toBe(false);
  });

  it("saves no entrance for later while the list is collapsed", () => {
    const next = advancePresence(start("a"), rows("b"), "home", {
      ...visible,
      rowsVisible: false,
    });

    expect(describeRows(next)).toEqual(["b"]);
  });

  it("holds the rows of an emptied list while it leaves as a whole", () => {
    const emptied = advancePresence(start("a", "b"), [], "home", visible);

    expect(describeRows(emptied)).toEqual(["a", "b"]);
    expect(emptied.eased).toBe(true);
  });

  it("returns an emptied list without replaying row entrances", () => {
    const emptied = advancePresence(start("a"), [], "home", visible);
    const returned = advancePresence(emptied, rows("b"), null, visible);

    expect(describeRows(returned)).toEqual(["b"]);
  });
});

describe("settlePresence", () => {
  it("drops a row once it has left and forgets a finished entrance", () => {
    const next = advancePresence(start("a"), rows("b"), "home", visible);

    expect(describeRows(settlePresence(next, "a"))).toEqual(["b+"]);
    expect(describeRows(settlePresence(next, "b"))).toEqual(["a-", "b"]);
  });
});
