import { describe, expect, it } from "bun:test";
import { deviceTimeZone } from "../../src/utils/timezone";

describe("deviceTimeZone", () => {
  it("returns a non-empty timezone name", () => {
    expect(deviceTimeZone().length).toBeGreaterThan(0);
  });
});
