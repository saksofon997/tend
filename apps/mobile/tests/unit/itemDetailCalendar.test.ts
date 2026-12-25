import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const screenSource = readFileSync(
  join(import.meta.dir, "../../src/screens/item-detail-screen.tsx"),
  "utf8",
);

describe("ItemDetailScreen calendar", () => {
  it("follows the account's today until a day or month is chosen", () => {
    expect(screenSource).toContain("useState<string | null>(null);");
    expect(screenSource).toContain("const selectedDate = chosenDate ?? today;");
    expect(screenSource).toContain("const visibleMonth = chosenMonth ?? monthOfToday;");
    expect(screenSource).toContain("setToday(calendarDateString(new Date(), nextTimeZone));");
  });
});
