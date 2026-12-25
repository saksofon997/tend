import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type SurfaceDriver, createSurfaceTransition } from "../../src/utils/surfaceTransition";

function setup() {
  const settled: boolean[] = [];
  const jumps: number[] = [];
  const runs: Array<{ value: number; end: (finished: boolean) => void; stopped: boolean }> = [];
  const driver: SurfaceDriver = {
    jump: (value) => jumps.push(value),
    animate: (value, end) => {
      const run = { value, end, stopped: false };
      runs.push(run);
      return () => {
        run.stopped = true;
        end(false);
      };
    },
  };
  const transition = createSurfaceTransition((open) => settled.push(open));

  return {
    go: (open: boolean, reduceMotion = false) => transition(open, reduceMotion, driver),
    jumps,
    runs,
    settled,
  };
}

describe("detail and Edit transition", () => {
  it("stays quiet when the detail first appears", () => {
    const { go, runs, settled } = setup();

    go(false);
    runs[0]?.end(true);

    expect(settled).toEqual([]);
  });

  it("settles once forward and once in reverse", () => {
    const { go, runs, settled } = setup();

    go(true);
    runs[0]?.end(true);
    go(false);
    runs[1]?.end(true);

    expect(runs.map((run) => run.value)).toEqual([1, 0]);
    expect(settled).toEqual([true, false]);
  });

  it("only settles the final direction when interrupted", () => {
    const { go, runs, settled } = setup();

    const stopEnter = go(true);
    stopEnter();
    const stopExit = go(false);
    stopExit();
    go(true);
    runs[2]?.end(true);

    expect(settled).toEqual([true]);
  });

  it("jumps to the final state with reduced motion", () => {
    const { go, jumps, runs, settled } = setup();

    go(true, true);
    go(false, true);

    expect(runs).toEqual([]);
    expect(jumps).toEqual([1, 0]);
    expect(settled).toEqual([true, false]);
  });

  it("finishes at once when reduced motion turns on mid-transition", () => {
    const { go, jumps, settled } = setup();

    const stop = go(true);
    stop();
    go(true, true);

    expect(jumps).toEqual([1]);
    expect(settled).toEqual([true]);
  });

  it("does not settle again when reduced motion changes at rest", () => {
    const { go, runs, settled } = setup();

    go(true);
    runs[0]?.end(true);
    go(true, true);

    expect(settled).toEqual([true]);
  });
});

describe("item modal", () => {
  const appSource = readFileSync(join(import.meta.dir, "../../App.tsx"), "utf8");
  const home = appSource.slice(
    appSource.indexOf("function HomeScreen("),
    appSource.indexOf("function ActivityScreen("),
  );

  it("hosts detail and Edit on one modal surface", () => {
    expect(home.match(/<Modal\b/g)).toHaveLength(1);
    expect(home).toContain("<ForwardSurface");
  });

  it("sends system Back to Edit while Edit is open", () => {
    expect(home).toContain("editCloseRequest.current?.()");
  });
});
