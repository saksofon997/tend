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
      title: "Mala nedelja je i dalje nedelja",
      body: "Tiha nedelja ovde je sasvim u redu. Jedan mali tend je dovoljan kad god imaš prostora.",
    });
    expect(weeklySupportCopy(2, "sr")).toEqual({
      title: "Briga je našla nekoliko trenutaka",
      body: "Malo pažnje ove nedelje je sasvim dovoljno. Tend će ostatak držati laganim.",
    });
    expect(weeklySupportCopy(4, "sr")).toEqual({
      title: "Vratio/la si se na nekoliko stvari",
      body: "Briga se pojavila više puta ove nedelje. Zadrži ritam koji ti prija.",
    });
  });

  it("uses English weekly copy when no language is given", () => {
    for (const count of [0, 2, 4]) {
      expect(weeklySupportCopy(count)).toEqual(weeklySupportCopy(count, "en"));
    }
  });

  it("does not claim nothing needed tending or infer care from missing logs in en or sr", () => {
    const enCopy = weeklySupportCopy(0, "en");
    expect(enCopy.body.toLowerCase()).not.toContain("nothing needed");
    expect(enCopy.body.toLowerCase()).not.toContain("nothing was tended");
    expect(enCopy.body.toLowerCase()).not.toContain("no care");

    const srCopy = weeklySupportCopy(0, "sr");
    expect(srCopy.title.length).toBeGreaterThan(0);
    expect(srCopy.body.toLowerCase()).not.toContain("ništa nije");
    expect(srCopy.body.toLowerCase()).not.toContain("propust");
    expect(srCopy.body.toLowerCase()).not.toContain("kasni");
    expect(weeklySupportCopy(1, "sr").title.length).toBeGreaterThan(0);
    expect(weeklySupportCopy(4, "sr").title.length).toBeGreaterThan(0);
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
