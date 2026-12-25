"use client";

import { ItemForm, type ItemFormValues } from "@/components/forms/item-form";
import { OnboardingLayout } from "@/components/layout/onboarding-layout";
import { OnboardingStep } from "@/components/layout/onboarding-step";
import { PromoCarousel } from "@/components/onboarding/promo-carousel";
import { PresetCard } from "@/components/tend/preset-card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SHARED_PROMO_CAROUSEL_OPTS } from "@/lib/carousel/promo-carousel-config";
import { useI18n } from "@/lib/i18n/client";
import { LIFE_AREA_TRANSLATION_KEYS } from "@/lib/i18n/labels";
import { LIFE_AREA_ORDER } from "@/lib/onboarding/constants";
import { ONBOARDING_PROMO_SLIDES } from "@/lib/onboarding/promo-slides";
import { ONBOARDING_STEP_NUMBERS, ONBOARDING_TOTAL_STEPS } from "@/lib/onboarding/steps";
import { browserTimeZone } from "@/lib/users/browser-timezone";
import { adoptDefaultTimeZone, zoneForAccount } from "@/lib/users/default-timezone";
import { cn } from "@/lib/utils";
import { PRESETS_BY_AREA } from "@tend/domain";
import type { LifeArea, TendItemType, TendPreset } from "@tend/domain";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Step = "welcome" | "choose" | "preset" | "item-form";
type ItemFormOrigin = "choose" | "preset";

interface ItemDraft {
  name: string;
  type: TendItemType;
  rhythmDays: number;
  lifeArea: LifeArea | null;
}

const DEFAULT_DRAFT: ItemDraft = {
  name: "",
  type: "want",
  rhythmDays: 7,
  lifeArea: null,
};

const STEP_MAP: Record<Step, number> = {
  welcome: ONBOARDING_STEP_NUMBERS.welcome,
  choose: ONBOARDING_STEP_NUMBERS.choose,
  preset: ONBOARDING_STEP_NUMBERS.preset,
  "item-form": ONBOARDING_STEP_NUMBERS.itemForm,
};

export function OnboardingFlow({ savedTimeZone }: { savedTimeZone: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const [timeZone] = useState(() => zoneForAccount(savedTimeZone, browserTimeZone()));
  const [step, setStep] = useState<Step>("welcome");
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedArea, setSelectedArea] = useState<Exclude<LifeArea, "personal">>("self_care");
  const [itemFormOrigin, setItemFormOrigin] = useState<ItemFormOrigin>("choose");
  const [draft, setDraft] = useState<ItemDraft>(DEFAULT_DRAFT);

  async function establishTimeZone(): Promise<boolean> {
    try {
      await adoptDefaultTimeZone();
      return true;
    } catch {
      return false;
    }
  }

  async function finishOnboarding() {
    setSubmitting(true);
    setError(null);

    if (!(await establishTimeZone())) {
      setError(t("errors.onboarding.finish"));
      setSubmitting(false);
      return;
    }

    const response = await fetch("/api/v1/onboarding", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed: true }),
    });

    if (!response.ok) {
      const body = (await response.json()) as { error?: string };
      setError(body.error ?? t("errors.onboarding.finish"));
      setSubmitting(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  async function saveFirstItem(values: ItemFormValues) {
    if (!values.name.trim()) {
      setError(t("errors.item.nameRequired"));
      return;
    }

    setSubmitting(true);
    setError(null);

    // The server reads the chosen day in the saved zone, so that has to be right before the item exists.
    if (!(await establishTimeZone())) {
      setError(t("errors.item.create"));
      setSubmitting(false);
      return;
    }

    const createResponse = await fetch("/api/v1/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: values.name.trim(),
        type: values.type,
        rhythmDays: values.rhythmDays,
        lifeArea: values.lifeArea,
        lastTendedOn: values.chosenTendedDate,
      }),
    });

    if (!createResponse.ok) {
      const body = (await createResponse.json()) as { error?: string };
      setError(body.error ?? t("errors.item.create"));
      setSubmitting(false);
      return;
    }

    await finishOnboarding();
  }

  function openPreset(preset: TendPreset) {
    setDraft({
      name: preset.name,
      type: preset.type,
      rhythmDays: preset.rhythmDays,
      lifeArea: preset.lifeArea,
    });
    setItemFormOrigin("preset");
    setStep("item-form");
  }

  function openCustomItemForm() {
    setDraft(DEFAULT_DRAFT);
    setItemFormOrigin("choose");
    setStep("item-form");
  }

  if (step === "welcome") {
    const promoSlide = ONBOARDING_PROMO_SLIDES[carouselIndex];

    return (
      <OnboardingLayout>
        <OnboardingStep
          step={STEP_MAP[step]}
          totalSteps={ONBOARDING_TOTAL_STEPS}
          stableCaption
          title={carouselIndex === 0 ? t("onboarding.welcome.title") : t(promoSlide.titleKey)}
          description={t(promoSlide.descriptionKey)}
          footer={
            <>
              <Button type="button" onClick={() => setStep("choose")}>
                {t("onboarding.addFirstItem")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={finishOnboarding}
                disabled={submitting}
              >
                {submitting ? t("onboarding.skipping") : t("onboarding.skipToApp")}
              </Button>
            </>
          }
        >
          <PromoCarousel
            slides={ONBOARDING_PROMO_SLIDES}
            activeIndex={carouselIndex}
            onActiveIndexChange={setCarouselIndex}
            {...SHARED_PROMO_CAROUSEL_OPTS}
          />
          {error ? (
            <Alert variant="error" className="mt-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
        </OnboardingStep>
      </OnboardingLayout>
    );
  }

  if (step === "choose") {
    return (
      <OnboardingLayout>
        <OnboardingStep
          step={STEP_MAP[step]}
          totalSteps={ONBOARDING_TOTAL_STEPS}
          title={t("onboarding.choose.title")}
          description={t("onboarding.choose.description")}
          footer={
            <>
              <Button type="button" onClick={openCustomItemForm}>
                {t("onboarding.addMyOwn")}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setStep("preset")}>
                {t("onboarding.browseSuggestions")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={finishOnboarding}
                disabled={submitting}
              >
                {submitting ? t("onboarding.skipping") : t("onboarding.skipForNow")}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setStep("welcome")}>
                {t("onboarding.back")}
              </Button>
            </>
          }
        >
          {error ? (
            <Alert variant="error">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
        </OnboardingStep>
      </OnboardingLayout>
    );
  }

  if (step === "item-form") {
    return (
      <OnboardingLayout>
        <OnboardingStep
          step={STEP_MAP[step]}
          totalSteps={ONBOARDING_TOTAL_STEPS}
          title={t("onboarding.addFirstItem")}
          description={t("onboarding.form.description")}
          footer={
            <Button
              type="button"
              variant="ghost"
              onClick={() => setStep(itemFormOrigin === "preset" ? "preset" : "choose")}
              disabled={submitting}
            >
              {t("onboarding.back")}
            </Button>
          }
        >
          <ItemForm
            timeZone={timeZone}
            initial={draft}
            onSubmit={saveFirstItem}
            submitLabel={t("onboarding.form.save")}
            error={error}
            submitting={submitting}
          />
        </OnboardingStep>
      </OnboardingLayout>
    );
  }

  if (step === "preset") {
    const presets = PRESETS_BY_AREA[selectedArea];

    return (
      <OnboardingLayout>
        <OnboardingStep
          step={STEP_MAP[step]}
          totalSteps={ONBOARDING_TOTAL_STEPS}
          title={t("onboarding.preset.title")}
          description={t("onboarding.preset.description")}
          footer={
            <Button type="button" variant="ghost" onClick={() => setStep("choose")}>
              {t("onboarding.back")}
            </Button>
          }
        >
          <div
            className="mb-4 flex flex-wrap gap-2"
            role="tablist"
            aria-label={t("items.add.lifeArea.label")}
          >
            {LIFE_AREA_ORDER.map((area) => (
              <button
                key={area}
                type="button"
                role="tab"
                aria-selected={selectedArea === area}
                onClick={() => setSelectedArea(area)}
                className={cn(
                  "min-h-11 rounded-[var(--tend-radius-chip)] px-3 py-1.5 text-xs font-medium transition-colors",
                  selectedArea === area
                    ? "tend-dew-selected"
                    : "tend-dew-soft text-muted-foreground hover:text-foreground",
                )}
              >
                {t(LIFE_AREA_TRANSLATION_KEYS[area])}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            {presets.map((preset) => (
              <PresetCard
                key={preset.name}
                name={preset.name}
                type={preset.type}
                rhythmDays={preset.rhythmDays}
                onSelect={() => openPreset(preset)}
              />
            ))}
          </div>
        </OnboardingStep>
      </OnboardingLayout>
    );
  }

  return null;
}
