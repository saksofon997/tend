export type OnboardingStepKey = "welcome" | "choose" | "preset" | "itemForm";
export type ItemFormOrigin = "choose" | "preset";

export function onboardingPreviousStep(
  step: OnboardingStepKey,
  itemFormOrigin: ItemFormOrigin,
): OnboardingStepKey | null {
  switch (step) {
    case "welcome":
      return null;
    case "choose":
      return "welcome";
    case "preset":
      return "choose";
    case "itemForm":
      return itemFormOrigin;
  }
}

export function onboardingStepNumber(
  step: OnboardingStepKey,
  itemFormOrigin: ItemFormOrigin,
): number {
  const previousStep = onboardingPreviousStep(step, itemFormOrigin);

  return previousStep ? onboardingStepNumber(previousStep, itemFormOrigin) + 1 : 1;
}
