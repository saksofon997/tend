import { describe, expect, it } from "bun:test";
import { keyboardAvoidingBehavior, keyboardOverlap } from "../../src/utils/keyboardAvoidance";

describe("keyboardAvoidingBehavior", () => {
  it("uses padding on iOS so focused inputs can move above the keyboard", () => {
    expect(keyboardAvoidingBehavior("ios")).toBe("padding");
  });

  it("uses height on Android so scroll containers resize around the keyboard", () => {
    expect(keyboardAvoidingBehavior("android")).toBe("height");
  });
});

describe("keyboardOverlap", () => {
  const frame = { y: 24, height: 530 };

  it("reserves the part of the screen the keyboard covers", () => {
    expect(keyboardOverlap(frame, 340)).toBe(214);
  });

  it("reserves nothing once the window has already resized", () => {
    expect(keyboardOverlap({ y: 24, height: 316 }, 340)).toBe(0);
  });

  it("reserves nothing while the keyboard is closed", () => {
    expect(keyboardOverlap(frame, null)).toBe(0);
  });
});
