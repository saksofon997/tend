import { describe, expect, it } from "bun:test";
import {
  isWeeklySupportDue,
  weeklySupportCopy,
  weeklySupportLookbackStart,
  weeklySupportTone,
} from "../src/weekly-support";

describe("weekly support", () => {
  it("uses qualitative tones instead of a score", () => {
    expect(weeklySupportTone(0)).toBe("quiet");
    expect(weeklySupportTone(1)).toBe("present");
    expect(weeklySupportTone(3)).toBe("present");
    expect(weeklySupportTone(4)).toBe("steady");
  });

  it("keeps empty-week copy motivational rather than guilty", () => {
    const copy = weeklySupportCopy(0);
    expect(copy.title).toContain("small week");
    expect(copy.body.toLowerCase()).not.toContain("missed");
    expect(copy.body.toLowerCase()).not.toContain("forgot");
    expect(copy.body.toLowerCase()).not.toContain("overdue");
  });

  it("translates every weekly variant to Serbian", () => {
    expect(weeklySupportCopy(0, "sr")).toEqual({
      title: "I mirna nedelja je nedelja",
      body: "Ništa nije tražilo pažnju, i to je u redu. Jedan tihi tend je dovoljan kad imaš prostora.",
    });
    expect(weeklySupportCopy(2, "sr")).toEqual({
      title: "Briga je našla nekoliko trenutaka",
      body: "Nešto je ove nedelje dobilo tvoju pažnju. To je sasvim dovoljno. Tend će ostalo držati laganim.",
    });
    expect(weeklySupportCopy(4, "sr")).toEqual({
      title: "Nekoliko stvari je ponovo dobilo tvoju pažnju",
      body: "Briga se ove nedelje pojavila više puta. Zadrži ritam koji ti prija.",
    });
  });

  it("uses English weekly copy when no language is given", () => {
    for (const count of [0, 2, 4]) {
      expect(weeklySupportCopy(count)).toEqual(weeklySupportCopy(count, "en"));
    }
  });

  it("looks back seven days when counting tends", () => {
    const now = new Date("2026-08-17T15:00:00.000Z");
    expect(weeklySupportLookbackStart(now).toISOString()).toBe("2026-08-10T15:00:00.000Z");
  });

  it("waits for a daytime window and a week since the last note", () => {
    const now = new Date("2026-08-17T15:00:00.000Z");
    const firstEligibleAt = new Date("2026-08-01T12:00:00.000Z");

    expect(
      isWeeklySupportDue(now, "UTC", new Date("2026-08-16T12:00:00.000Z"), firstEligibleAt),
    ).toBe(false);
    expect(
      isWeeklySupportDue(now, "UTC", new Date("2026-08-10T12:00:00.000Z"), firstEligibleAt),
    ).toBe(true);
    expect(
      isWeeklySupportDue(new Date("2026-08-17T02:00:00.000Z"), "UTC", null, firstEligibleAt),
    ).toBe(false);
    expect(isWeeklySupportDue(now, "UTC", null, firstEligibleAt)).toBe(true);
  });
});
