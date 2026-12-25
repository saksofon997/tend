import { describe, expect, it } from "bun:test";
import { resolveAuthBack, resolveOnboardingBack } from "@utils/flowBack";

describe("resolveAuthBack", () => {
  it("leaves Back to Android on the splash root", () => {
    expect(resolveAuthBack("splash", "splash")).toEqual({ consume: false });
  });

  it("returns from sign-in to the splash", () => {
    expect(resolveAuthBack("signIn", "splash")).toEqual({ consume: true, next: "splash" });
  });

  it("returns from Forgot password to sign-in instead of leaving the app", () => {
    expect(resolveAuthBack("forgotPassword", "splash")).toEqual({
      consume: true,
      next: "signIn",
    });
  });

  it("returns from a password reset link to sign-in", () => {
    expect(resolveAuthBack("resetPassword", "splash")).toEqual({ consume: true, next: "signIn" });
  });

  it("returns from account creation to the screen that opened it", () => {
    expect(resolveAuthBack("register", "splash")).toEqual({ consume: true, next: "splash" });
    expect(resolveAuthBack("register", "signIn")).toEqual({ consume: true, next: "signIn" });
  });
});

describe("resolveOnboardingBack", () => {
  it("leaves Back to Android on the first-run root", () => {
    expect(resolveOnboardingBack("welcome", "choose", false)).toEqual({ consume: false });
  });

  it("walks back through the preset path one step at a time", () => {
    expect(resolveOnboardingBack("itemForm", "preset", false)).toEqual({
      consume: true,
      next: "preset",
    });
    expect(resolveOnboardingBack("preset", "preset", false)).toEqual({
      consume: true,
      next: "choose",
    });
    expect(resolveOnboardingBack("choose", "preset", false)).toEqual({
      consume: true,
      next: "welcome",
    });
  });

  it("returns from a custom first item to the choice step", () => {
    expect(resolveOnboardingBack("itemForm", "choose", false)).toEqual({
      consume: true,
      next: "choose",
    });
  });

  it("stays on the first item while it is being saved", () => {
    expect(resolveOnboardingBack("itemForm", "preset", true)).toEqual({ consume: true });
  });
});
