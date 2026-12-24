import { describe, expect, it } from "bun:test";
import {
  formatCalendarMonthLabel,
  formatDateInSentence,
  formatDatePickerLabel,
  formatEventDate,
  formatRelativeFromDays,
  formatRelativeShort,
  formatRelativeTended,
  formatRhythm,
} from "@/lib/design/relative-time";

describe("formatRelativeShort", () => {
  it("stays brief in both languages", () => {
    expect([null, 0, 1, 11].map((days) => formatRelativeShort(days))).toEqual([
      "Not yet",
      "Today",
      "Yesterday",
      "11 days ago",
    ]);
    expect([null, 0, 1, 21].map((days) => formatRelativeShort(days, "sr"))).toEqual([
      "Još nije",
      "Danas",
      "Juče",
      "Pre 21 dan",
    ]);
  });
});

describe("formatRelativeFromDays", () => {
  it("returns never tended when days are null", () => {
    expect(formatRelativeFromDays(null)).toBe("Never tended");
    expect(formatRelativeFromDays(null, { prefix: "Last tended" })).toBe("Never tended");
  });

  it("returns today for zero days", () => {
    expect(formatRelativeFromDays(0)).toBe("Last tended today");
  });

  it("returns yesterday for one day", () => {
    expect(formatRelativeFromDays(1)).toBe("Last tended yesterday");
  });

  it("returns day count for older values", () => {
    expect(formatRelativeFromDays(11)).toBe("Last tended 11 days ago");
  });

  it("formats Serbian last-tended copy with a prefix", () => {
    expect(formatRelativeFromDays(11, { locale: "sr", prefix: "Poslednji put pobrinuto" })).toBe(
      "Poslednji put pobrinuto pre 11 dana",
    );
  });
});

describe("formatRelativeTended", () => {
  const now = new Date("2026-06-15T12:00:00");

  it("returns never tended when date is null", () => {
    expect(formatRelativeTended(null, now)).toBe("Never tended");
  });

  it("returns today when tended same calendar day", () => {
    expect(formatRelativeTended(new Date("2026-06-15T08:00:00"), now)).toBe("Last tended today");
  });

  it("returns today when tended same calendar day at an early hour", () => {
    expect(formatRelativeTended(new Date(2026, 5, 15, 1, 0, 0), now)).toBe("Last tended today");
  });

  it("returns yesterday for one day ago", () => {
    expect(formatRelativeTended(new Date("2026-06-14T12:00:00"), now)).toBe(
      "Last tended yesterday",
    );
  });

  it("returns day count for older dates", () => {
    expect(formatRelativeTended(new Date("2026-06-04T12:00:00"), now)).toBe(
      "Last tended 11 days ago",
    );
  });
});

describe("formatRhythm", () => {
  it("formats common rhythms", () => {
    expect(formatRhythm(1)).toBe("Every day");
    expect(formatRhythm(7)).toBe("Every 7 days");
    expect(formatRhythm(14)).toBe("Every 2 weeks");
    expect(formatRhythm(30)).toBe("Every month");
  });

  it("formats custom day counts", () => {
    expect(formatRhythm(3)).toBe("Every 3 days");
  });

  it("formats Serbian rhythms", () => {
    expect(formatRhythm(1, "sr")).toBe("Svaki dan");
    expect(formatRhythm(7, "sr")).toBe("Na svakih 7 dana");
    expect(formatRhythm(3, "sr")).toBe("Na svaka 3 dana");
  });
});

describe("formatEventDate", () => {
  it("formats dates with the Serbian locale", () => {
    expect(formatEventDate("2026-05-31T12:00:00.000Z", "sr")).toContain("2026");
    expect(formatEventDate("2026-05-31T12:00:00.000Z", "sr")).not.toBe("May 31, 2026");
  });
});

describe("formatDatePickerLabel", () => {
  it("formats a YYYY-MM-DD value without a locale-typed placeholder", () => {
    expect(formatDatePickerLabel("2026-02-21", "en")).toBe("Feb 21, 2026");
    expect(formatDatePickerLabel("2026-02-21", "sr")).not.toContain("yyyy");
  });

  it("formats Serbian dates in Latin script", () => {
    expect(formatDatePickerLabel("2026-12-24", "sr")).toMatch(/dec/i);
    expect(formatDatePickerLabel("2026-12-24", "sr")).not.toMatch(/дец/i);
  });
});

describe("formatDateInSentence", () => {
  it("keeps a Serbian date from adding a second period in a sentence", () => {
    expect(formatDatePickerLabel("2026-12-24", "sr")).toMatch(/\.$/);
    expect(formatDateInSentence("2026-12-24", "sr")).not.toMatch(/\.$/);
    expect(`Pobrinuto ${formatDateInSentence("2026-12-24", "sr")}.`).not.toContain("..");
  });
});

describe("formatCalendarMonthLabel", () => {
  it("formats English and Latin Serbian month captions", () => {
    const december = new Date(2026, 11, 1);
    expect(formatCalendarMonthLabel(december, "en")).toBe("December 2026");
    expect(formatCalendarMonthLabel(december, "sr")).toMatch(/decembar 2026/i);
    expect(formatCalendarMonthLabel(december, "sr")).not.toMatch(/децембар/i);
  });
});
