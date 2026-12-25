import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const mobileRoot = join(import.meta.dir, "../..");
const appSource = readFileSync(join(mobileRoot, "App.tsx"), "utf8");
const hookSource = readFileSync(join(mobileRoot, "src/hooks/useActivityEvents.ts"), "utf8");

describe("ActivityScreen reversed date range", () => {
  it("explains reversed dates, keeps Clear available, and gates the request", () => {
    expect(appSource).toContain("resolveActivitySearch({ q: debouncedName, type, from, to })");
    expect(appSource).toContain("{hasFilters ? (");
    expect(appSource).toMatch(/useActivityEvents\(\s*api,\s*filters,\s*canRequest,?\s*\)/);
    expect(appSource).toContain('t("activity.search.reversedDates")');
    expect(appSource).toContain("!invertedDates && !loading");
  });

  it("does not request or expose unfiltered events while the search is disabled", () => {
    expect(hookSource).toContain("if (!enabled)");
    expect(hookSource).toContain("const visibleEvents = enabled ? list.entries : [];");
    expect(hookSource).toContain("hasMore: enabled && ");
  });
});
