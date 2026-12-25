import { describe, expect, it } from "bun:test";
import { buildActivityListQuery, resolveActivitySearch } from "../../src/utils/activitySearch";

describe("buildActivityListQuery", () => {
  it("keeps a numeric limit for check-in callers", () => {
    expect(buildActivityListQuery(100)).toBe("?limit=100");
  });

  it("omits empty look-up fields", () => {
    expect(buildActivityListQuery({ q: "  ", type: undefined })).toBe("");
  });

  it("encodes name, type, and dates", () => {
    expect(
      buildActivityListQuery({
        q: "plants",
        type: "must",
        from: "2026-08-01",
        to: "2026-08-19",
      }),
    ).toBe("?q=plants&type=must&from=2026-08-01&to=2026-08-19");
  });

  it("omits locale-typed dates so a reset does not send a broken from/to", () => {
    expect(
      buildActivityListQuery({
        from: "21. 02. yyyy",
        to: "dd. mm. yyyy",
      }),
    ).toBe("");
  });

  it("continues a filtered look-up from a cursor", () => {
    expect(buildActivityListQuery({ q: "plants", cursor: "abc-_1" })).toBe(
      "?cursor=abc-_1&q=plants",
    );
  });
});

describe("resolveActivitySearch", () => {
  it("treats reversed From/To dates as an active filter that must not be requested", () => {
    expect(resolveActivitySearch({ from: "2026-08-19", to: "2026-08-01" })).toEqual({
      canRequest: false,
      filters: { from: "2026-08-19", to: "2026-08-01" },
      hasFilters: true,
      invertedDates: true,
    });
  });

  it("keeps the chosen dates alongside other filters when reversed", () => {
    const search = resolveActivitySearch({
      q: " plants ",
      type: "must",
      from: "2026-08-19",
      to: "2026-08-01",
    });

    expect(search.canRequest).toBe(false);
    expect(search.hasFilters).toBe(true);
    expect(search.invertedDates).toBe(true);
    expect(search.filters).toEqual({
      q: "plants",
      type: "must",
      from: "2026-08-19",
      to: "2026-08-01",
    });
  });

  it("requests a same-day or forward date range", () => {
    expect(resolveActivitySearch({ from: "2026-08-01", to: "2026-08-01" })).toEqual({
      canRequest: true,
      filters: { from: "2026-08-01", to: "2026-08-01" },
      hasFilters: true,
      invertedDates: false,
    });
    expect(resolveActivitySearch({ from: "2026-08-01", to: "2026-08-19" }).canRequest).toBe(true);
  });

  it("reports no active filters for an empty look-up", () => {
    expect(resolveActivitySearch({ q: "  ", type: "", from: "", to: "" })).toEqual({
      canRequest: true,
      filters: {},
      hasFilters: false,
      invertedDates: false,
    });
  });

  it("keeps Clear available for a single date or name", () => {
    expect(resolveActivitySearch({ from: "2026-08-01" }).hasFilters).toBe(true);
    expect(resolveActivitySearch({ q: "plants" }).hasFilters).toBe(true);
    expect(resolveActivitySearch({ type: "want" }).hasFilters).toBe(true);
  });

  it("does not request a malformed date", () => {
    expect(resolveActivitySearch({ from: "21. 02. yyyy" }).canRequest).toBe(false);
  });
});
