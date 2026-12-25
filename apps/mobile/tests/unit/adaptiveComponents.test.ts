import { describe, expect, it } from "bun:test";
import { windowState } from "../helpers/nativeModuleMocks";

type Element = { props: Record<string, unknown> & { children: unknown } };

function collect(node: unknown, prop: string): unknown[] {
  if (Array.isArray(node)) {
    return node.flatMap((child) => collect(child, prop));
  }
  if (!node || typeof node !== "object") {
    return [];
  }
  const { props } = node as Element;
  return [...(prop in props ? [props[prop]] : []), ...collect(props.children, prop)];
}

const counts = [0, 12, 1234, 0, 5, 7, 3].map((count, weekday) => ({ weekday, count }));

describe("WeekdayRhythm", () => {
  it("speaks full weekday names with their counts in both layouts", async () => {
    const { WeekdayRhythm } = await import("../../src/components/weekday-rhythm");

    for (const fontScale of [1, 2]) {
      Object.assign(windowState, { width: 360, fontScale });
      const labels = collect(WeekdayRhythm({ counts }), "accessibilityLabel");

      expect(labels).toContain("Monday. Tended moments: 12");
      expect(labels).toHaveLength(8);
    }
  });
});

describe("StatRow", () => {
  it("keeps a value and its unit on one line when stacked", async () => {
    const { StatRow } = await import("../../src/components/stat-row");
    Object.assign(windowState, { width: 320, fontScale: 2 });

    const element = StatRow({ stats: [{ label: "In all", value: "1234", unit: "days" }] });

    expect(collect(element, "children")).toContain("\u00a0days");
  });
});
