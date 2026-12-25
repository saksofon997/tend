import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

function source(path: string) {
  return readFileSync(join(import.meta.dir, "../../src", path), "utf8");
}

const screen = source("screens/reflections-screen.tsx");
const motion = source("hooks/useReflectionMotion.ts");

describe("reflection motion", () => {
  it("moves the page without resizing it on every frame", () => {
    expect(screen).toContain("style={[styles.pager, motion.pageStyle]}");
    expect(motion).toContain("useNativeDriver: true");
    expect(motion).not.toContain("Animated.spring");
  });

  it("settles immediately when reduced motion is switched on", () => {
    expect(screen).toContain("useReducedMotion()");
    expect(motion).toContain("offset.setValue(0);");
    expect(motion).toContain("pageOpacity.setValue(1);");
  });

  it("holds the writing header's width while the save state changes", () => {
    expect(screen).toContain('widest={[t("reflections.saving"), t("reflections.saved")]}');
  });
});
