import { describe, expect, it } from "bun:test";
import { setLocale } from "../../src/i18n";
import { formatDateInSentence, formatDisplayDate } from "../../src/utils/dates";

describe("formatDisplayDate", () => {
  it("formats Serbian dates in Latin script", () => {
    setLocale("sr");
    expect(formatDisplayDate("2026-12-24")).toMatch(/dec/i);
    expect(formatDisplayDate("2026-12-24")).not.toMatch(/дец/i);
    setLocale("en");
  });
});

describe("formatDateInSentence", () => {
  it("keeps a Serbian date from adding a second period in a sentence", () => {
    setLocale("sr");
    expect(formatDisplayDate("2026-12-24")).toMatch(/\.$/);
    expect(formatDateInSentence("2026-12-24")).not.toMatch(/\.$/);
    expect(`Pobrinuto ${formatDateInSentence("2026-12-24")}.`).not.toContain("..");
    setLocale("en");
  });
});
