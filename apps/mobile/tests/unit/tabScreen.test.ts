import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const mobileRoot = join(import.meta.dir, "../..");
const read = (path: string) => readFileSync(join(mobileRoot, path), "utf8");

describe("tab screen wiring", () => {
  it("gives every tab its own entrance so an interrupted one cannot carry over", () => {
    expect(read("App.tsx")).toContain("<TabScreen key={activeTab}");
  });

  it("drives the screen and the dew marker with the same timing", () => {
    for (const source of [read("App.tsx"), read("src/components/tab-screen.tsx")]) {
      expect(source).toContain("TAB_TRANSITION_MS");
      expect(source).toContain("Easing.bezier(...TAB_TRANSITION_BEZIER)");
    }
  });
});
