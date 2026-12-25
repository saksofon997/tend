import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ADD_BUTTON_SIZE, MIN_TAB_WIDTH, centeredTabWidths } from "@utils/bottomBar";

const app = readFileSync(join(import.meta.dir, "../../App.tsx"), "utf8");
const bar = app.slice(app.indexOf("function BottomBar("), app.indexOf("function AuthFormShell("));

function style(name: string) {
  const start = app.indexOf(`\n  ${name}: {`);
  return app.slice(start, app.indexOf("\n  },", start));
}

const sum = (widths: number[]) => widths.reduce((total, width) => total + width, 0);

describe("bottom navigation slots", () => {
  it("gives both sides of the add button the same width when labels allow", () => {
    const widths = centeredTabWidths(344, [57.1, 42, 52.5, 87.4]) ?? [];

    expect(sum(widths.slice(0, 2))).toBe((344 - ADD_BUTTON_SIZE) / 2);
    expect(sum(widths.slice(2))).toBe((344 - ADD_BUTTON_SIZE) / 2);
  });

  it("never makes a slot narrower than its label or a touch target", () => {
    const labels = [30, 77.6, 59.9, 57.2];
    const widths = centeredTabWidths(400, labels) ?? [];

    expect(widths).toHaveLength(4);
    for (const [index, width] of widths.entries()) {
      expect(width).toBeGreaterThanOrEqual(Math.max(labels[index] ?? 0, MIN_TAB_WIDTH));
    }
  });

  it("lets slots follow their labels when one side needs more than half the row", () => {
    expect(centeredTabWidths(312, [57.1, 42, 52.5, 87.4])).toBeNull();
  });
});

describe("bottom navigation bar", () => {
  it("shows every label whole and keeps font scaling on", () => {
    expect(bar).not.toContain("numberOfLines");
    expect(bar).not.toContain("allowFontScaling");
    expect(bar).not.toContain("maxFontSizeMultiplier");
    expect(style("bottomBarRow")).toContain('flexWrap: "wrap"');
    expect(style("tabButton")).toContain('flexBasis: "auto"');
  });

  it("makes the raised add circle itself the pressable", () => {
    expect(style("addTabButton")).toContain("height: ADD_BUTTON_SIZE");
    expect(style("addTabButton")).toContain("marginBottom: ADD_BUTTON_RAISE");
    expect(style("addTabButton")).not.toContain("marginTop");
    expect(app).not.toContain("addTabIconWrap");
  });

  it("exposes destinations to screen readers as selectable tabs", () => {
    expect(bar).toContain('accessibilityRole="tablist"');
    expect(bar).toContain('accessibilityRole="tab"');
    expect(bar).toContain("accessibilityState={{ disabled, selected: active }}");
    expect(bar).not.toContain('accessibilityRole="button"');
  });
});
