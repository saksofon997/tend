import type { KeyboardAvoidingViewProps } from "react-native";

export function keyboardAvoidingBehavior(platform: string): KeyboardAvoidingViewProps["behavior"] {
  return platform === "ios" ? "padding" : "height";
}

export function keyboardOverlap(
  frame: { y: number; height: number },
  keyboardTop: number | null,
): number {
  if (keyboardTop === null) {
    return 0;
  }
  return Math.max(0, frame.y + frame.height - keyboardTop);
}
