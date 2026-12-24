import { describe, expect, it } from "bun:test";
import { serbianDayForms } from "../src/serbian";

describe("serbianDayForms", () => {
  it("uses the singular for numbers ending in one", () => {
    expect(serbianDayForms(21)).toEqual({ svaki: "svaki", dana: "dan" });
    expect(serbianDayForms(101)).toEqual({ svaki: "svaki", dana: "dan" });
  });

  it("uses the paucal for numbers ending in two to four", () => {
    expect(serbianDayForms(3)).toEqual({ svaki: "svaka", dana: "dana" });
    expect(serbianDayForms(24)).toEqual({ svaki: "svaka", dana: "dana" });
  });

  it("uses the plural for the rest, including eleven to fourteen", () => {
    for (const count of [0, 5, 7, 11, 12, 14, 20, 112]) {
      expect(serbianDayForms(count)).toEqual({ svaki: "svakih", dana: "dana" });
    }
  });
});
