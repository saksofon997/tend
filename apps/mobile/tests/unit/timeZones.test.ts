import { afterEach, describe, expect, it } from "bun:test";
import { isValidTimeZone } from "@tend/domain";
import { setLocale } from "../../src/i18n";
import { describeTimeZone, findTimeZones, listTimeZones } from "../../src/utils/timeZones";

function search(query: string, saved: string | null = null, device = "Europe/Belgrade") {
  return findTimeZones({ zones: listTimeZones(), query, saved, device });
}

function ids(rows: Array<{ id: string }>) {
  return rows.map((row) => row.id);
}

afterEach(() => setLocale("en"));

describe("listTimeZones", () => {
  it("offers UTC and every listed zone under a unique, usable identifier", () => {
    const zones = ids(listTimeZones());

    expect(zones).toContain("UTC");
    expect(zones.length).toBeGreaterThan(400);
    expect(new Set(zones).size).toBe(zones.length);
    expect(zones.filter((id) => !isValidTimeZone(id))).toEqual([]);
  });
});

describe("describeTimeZone", () => {
  it("names a nested zone by city and region", () => {
    expect(describeTimeZone("America/Argentina/Buenos_Aires")).toMatchObject({
      city: "Buenos Aires",
      region: "Americas · Argentina",
    });
  });

  it("keeps a former identifier while showing the current city name", () => {
    expect(describeTimeZone("Asia/Calcutta")).toMatchObject({
      id: "Asia/Calcutta",
      city: "Kolkata",
    });
  });

  it("uses Serbian city and region names", () => {
    setLocale("sr");

    expect(describeTimeZone("Europe/Belgrade")).toMatchObject({
      city: "Beograd",
      region: "Evropa",
    });
  });

  it("falls back to the identifier for an unknown area", () => {
    expect(describeTimeZone("Etc/GMT+2")).toMatchObject({ city: "GMT+2", region: "Etc" });
  });
});

describe("findTimeZones", () => {
  it("pins the saved and device zones without repeating them", () => {
    const { pinned, others } = search("", "Asia/Tokyo");

    expect(ids(pinned)).toEqual(["Asia/Tokyo", "Europe/Belgrade"]);
    expect(pinned[0]).toMatchObject({ isSaved: true, isDevice: false });
    expect(pinned[1]).toMatchObject({ isSaved: false, isDevice: true });
    expect(ids(others)).not.toContain("Asia/Tokyo");
    expect(ids(others)).not.toContain("Europe/Belgrade");
  });

  it("merges saved and device zones reported under different identifiers", () => {
    const { pinned, others } = search("", "Asia/Kolkata", "Asia/Calcutta");

    expect(pinned).toHaveLength(1);
    expect(pinned[0]).toMatchObject({ id: "Asia/Calcutta", isSaved: true, isDevice: true });
    expect(ids(others)).not.toContain("Asia/Kolkata");
  });

  it("pins only the device zone while the saved zone is unknown", () => {
    expect(ids(search("").pinned)).toEqual(["Europe/Belgrade"]);
  });

  it("searches by city regardless of case, spacing and accents", () => {
    expect(ids(search("  sao PAULO ").others)).toEqual(["America/Sao_Paulo"]);
    expect(ids(search("new_york").others)).toEqual(["America/New_York"]);
  });

  it("searches by region, combined with a city", () => {
    const europe = search("europe").others;

    expect(europe.length).toBeGreaterThan(40);
    expect(europe.every((zone) => zone.region === "Europe")).toBe(true);
    expect(ids(search("americas salta").others)).toEqual(["America/Argentina/Salta"]);
  });

  it("searches Serbian and English names in Serbian", () => {
    setLocale("sr");

    expect(ids(search("bec").others)[0]).toBe("Europe/Vienna");
    expect(ids(search("vienna").others)).toEqual(["Europe/Vienna"]);
    expect(ids(search("los andjeles").others)).toEqual(["America/Los_Angeles"]);
  });

  it("lists cities that start with the query first", () => {
    expect(ids(search("york").others)).toContain("America/New_York");
    expect(ids(search("par").others)[0]).toBe("America/Paramaribo");
  });

  it("returns nothing for an unknown place", () => {
    expect(search("atlantis")).toEqual({ pinned: [], others: [] });
  });
});
