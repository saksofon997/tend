import { describe, expect, it } from "bun:test";
import { sharedWithEmailUpdate } from "../src/sharing";

describe("sharedWithEmailUpdate", () => {
  it("omits sharing when the email was left alone", () => {
    expect(sharedWithEmailUpdate("owner@example.com", "owner@example.com")).toEqual({});
  });

  it("omits sharing when only case or surrounding spaces differ", () => {
    expect(sharedWithEmailUpdate("owner@example.com", " Owner@Example.com ")).toEqual({});
  });

  it("omits sharing when an unshared item stays unshared", () => {
    expect(sharedWithEmailUpdate(undefined, " ")).toEqual({});
    expect(sharedWithEmailUpdate(null, "")).toEqual({});
  });

  it("sends a new or replaced email", () => {
    expect(sharedWithEmailUpdate(null, " friend@example.com ")).toEqual({
      sharedWithEmail: "friend@example.com",
    });
    expect(sharedWithEmailUpdate("old@example.com", "new@example.com")).toEqual({
      sharedWithEmail: "new@example.com",
    });
  });

  it("sends null when the email is cleared", () => {
    expect(sharedWithEmailUpdate("friend@example.com", "")).toEqual({ sharedWithEmail: null });
  });
});
