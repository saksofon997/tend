export type AuthMode = "splash" | "signIn" | "register" | "forgotPassword" | "resetPassword";
export type RegisterOrigin = "splash" | "signIn";
export type OnboardingStepKey = "welcome" | "choose" | "preset" | "itemForm";
export type ItemFormOrigin = "choose" | "preset";

export type FlowBackAction<Step> = {
  consume: boolean;
  next?: Step;
};

export function resolveAuthBack(
  mode: AuthMode,
  registerOrigin: RegisterOrigin,
): FlowBackAction<AuthMode> {
  switch (mode) {
    case "splash":
      return { consume: false };
    case "signIn":
      return { consume: true, next: "splash" };
    case "register":
      return { consume: true, next: registerOrigin };
    case "forgotPassword":
    case "resetPassword":
      return { consume: true, next: "signIn" };
  }
}

export function resolveOnboardingBack(
  step: OnboardingStepKey,
  itemFormOrigin: ItemFormOrigin,
  submitting: boolean,
): FlowBackAction<OnboardingStepKey> {
  switch (step) {
    case "welcome":
      return { consume: false };
    case "choose":
      return { consume: true, next: "welcome" };
    case "preset":
      return { consume: true, next: "choose" };
    case "itemForm":
      // Leaving mid-save would drop the user out of a request that still completes.
      return submitting ? { consume: true } : { consume: true, next: itemFormOrigin };
  }
}
