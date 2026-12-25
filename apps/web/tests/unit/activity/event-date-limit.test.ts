import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const components = join(import.meta.dir, "../../../components/tend");

describe("history date editing", () => {
  for (const file of ["tend-event-row.tsx", "activity-list-item.tsx"]) {
    it(`does not offer days after the account's today in ${file}`, () => {
      expect(readFileSync(join(components, file), "utf8")).toContain(
        "max={todayDateInputValue(timeZone)}",
      );
    });
  }
});
