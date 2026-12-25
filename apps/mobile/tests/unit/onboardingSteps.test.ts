import { describe, expect, it, mock } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { setLocale } from "../../src/i18n";
import { onboardingPreviousStep, onboardingStepNumber } from "../../src/utils/onboardingSteps";
import "../helpers/nativeModuleMocks";

mock.module("lucide-react-native", () => ({ ChevronLeft: "ChevronLeft" }));

const appSource = readFileSync(join(import.meta.dir, "../../App.tsx"), "utf8");

describe("onboarding steps", () => {
  it("does not skip a number when adding your own item", () => {
    expect(onboardingStepNumber("welcome", "choose")).toBe(1);
    expect(onboardingStepNumber("choose", "choose")).toBe(2);
    expect(onboardingStepNumber("itemForm", "choose")).toBe(3);
  });

  it("counts the suggestions screen on the suggestions path", () => {
    expect(onboardingStepNumber("preset", "choose")).toBe(3);
    expect(onboardingStepNumber("itemForm", "preset")).toBe(4);
  });

  it("goes back along the path that was taken", () => {
    expect(onboardingPreviousStep("welcome", "choose")).toBeNull();
    expect(onboardingPreviousStep("choose", "preset")).toBe("welcome");
    expect(onboardingPreviousStep("preset", "choose")).toBe("choose");
    expect(onboardingPreviousStep("itemForm", "choose")).toBe("choose");
    expect(onboardingPreviousStep("itemForm", "preset")).toBe("preset");
  });
});

describe("OnboardingHeader", () => {
  it("shows the step without a total in both languages", async () => {
    const { OnboardingHeader } = await import("../../src/components/onboarding-header");
    const label = () => OnboardingHeader({ stepNumber: 3 }).props.children[1].props.children;

    setLocale("sr");
    expect(label()).toBe("Korak 3");
    setLocale("en");
    expect(label()).toBe("Step 3");
  });

  it("offers Back only when there is a previous step", async () => {
    const { OnboardingHeader } = await import("../../src/components/onboarding-header");
    const onBack = () => undefined;

    expect(OnboardingHeader({ stepNumber: 1 }).props.children[0]).toBeNull();

    const back = OnboardingHeader({ stepNumber: 2, onBack, backDisabled: true }).props.children[0];

    expect(back.props).toMatchObject({ label: "Back", disabled: true, onPress: onBack });
  });

  it("sits above the onboarding heading, and each step opens at the top", () => {
    expect(appSource.indexOf("<OnboardingHeader")).toBeLessThan(
      appSource.indexOf("<Text style={styles.onboardingTitle}>"),
    );
    expect(appSource).toContain("key={step}");
  });
});
