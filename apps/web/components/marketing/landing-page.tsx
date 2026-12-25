"use client";

import { LanguageSelect } from "@/components/layout/language-select";
import { SiteFooter } from "@/components/layout/site-footer";
import { TendLogoLink } from "@/components/layout/tend-logo-link";
import { TendSceneBackground } from "@/components/layout/tend-scene-background";
import { LandingCheckInSample } from "@/components/marketing/landing-check-in-sample";
import { LandingPromoPreview } from "@/components/marketing/landing-promo-preview";
import { LandingRitualWalkthrough } from "@/components/marketing/landing-ritual-walkthrough";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { appUrl } from "@/lib/canonical-host";
import { useI18n } from "@/lib/i18n/client";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export const LANDING_SECTION_CLASS = "mt-16 border-t border-border pt-10";
export const LANDING_SECTION_INTRO_CLASS =
  "mx-auto max-w-2xl rounded-xl bg-card px-5 py-4 text-center";
export const LANDING_POINT_GRID_CLASS = "mt-8 grid gap-6 sm:grid-cols-3";

export function LandingPage() {
  const { t } = useI18n();

  return (
    <div className="relative flex min-h-screen flex-col">
      <TendSceneBackground />
      <header className="tend-marketing-column relative z-10 flex items-center justify-between gap-2 py-3 sm:py-5">
        <TendLogoLink imageClassName="h-7 w-auto sm:h-8" priority />
        <div className="flex items-center gap-1.5 sm:gap-2">
          <LanguageSelect id="landing-language" className="w-[6.25rem]" />
          <Button variant="secondary" size="sm" className="h-9" asChild>
            <Link href={appUrl("/login")}>{t("landing.signIn")}</Link>
          </Button>
        </div>
      </header>

      <main className="tend-marketing-column relative z-10 flex flex-1 flex-col pb-12 pt-3 sm:pt-6 lg:pt-10">
        <section className="grid gap-8 sm:gap-10 lg:grid-cols-2 lg:items-center lg:gap-12 xl:gap-16">
          <div className="min-w-0 max-w-xl">
            <h1 className="font-display text-[length:var(--tend-text-hero)] font-medium leading-[1.15] text-balance text-foreground">
              {t("landing.title")}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground text-pretty sm:text-[length:var(--tend-text-lg)]">
              {t("landing.subtitle")}
            </p>
            <Button size="lg" className="mt-6 h-12 w-full px-8 sm:mt-8 sm:w-auto" asChild>
              <Link href={appUrl("/register")}>{t("landing.createAccount")}</Link>
            </Button>
          </div>

          <div className="w-full min-w-0">
            <LandingPromoPreview />
          </div>
        </section>

        <section aria-labelledby="landing-how-it-works-title" className={LANDING_SECTION_CLASS}>
          <LandingSectionIntro
            id="landing-how-it-works-title"
            title={t("landing.howItWorks")}
            subtitle={t("landing.ritual.intro")}
          />
          <LandingRitualWalkthrough />
        </section>

        <LandingSharedCare />

        <section aria-labelledby="landing-check-in-title" className={LANDING_SECTION_CLASS}>
          <LandingSectionIntro
            id="landing-check-in-title"
            title={t("landing.checkIn.title")}
            subtitle={t("landing.checkIn.subtitle")}
          />
          <LandingCheckInSample />
        </section>

        <section aria-labelledby="landing-closing-title" className={LANDING_SECTION_CLASS}>
          <LandingSectionIntro id="landing-closing-title" title={t("landing.closing.title")}>
            <Button size="lg" className="mt-5" asChild>
              <Link href={appUrl("/register")}>{t("landing.createAccount")}</Link>
            </Button>
          </LandingSectionIntro>
        </section>
      </main>

      <div className="relative z-10">
        <SiteFooter variant="landing" />
      </div>
    </div>
  );
}

function LandingSharedCare() {
  const { t } = useI18n();

  return (
    <section aria-labelledby="landing-features-title" className={LANDING_SECTION_CLASS}>
      <Card className="grid overflow-hidden lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:grid-rows-[1fr_auto_auto_1fr]">
        <h2
          id="landing-features-title"
          className="px-5 pb-4 pt-6 font-display text-2xl font-medium text-foreground text-balance sm:px-8 lg:col-start-2 lg:row-start-2 lg:px-10"
        >
          {t("landing.features.title")}
        </h2>
        <Image
          src="/promo/tend-friend.png"
          alt={t("landing.features.imageAlt")}
          width={1448}
          height={1086}
          sizes="(max-width: 1023px) 100vw, 40rem"
          className="h-auto w-full self-center lg:col-start-1 lg:row-span-4 lg:row-start-1"
        />
        <div className="px-5 pb-6 pt-5 sm:px-8 lg:col-start-2 lg:row-start-3 lg:px-10 lg:pt-0">
          <h3 className="font-display text-lg font-medium text-foreground">
            {t("landing.features.story.title")}
          </h3>
          <div className="mt-2 grid max-w-prose gap-3 text-base leading-relaxed text-muted-foreground text-pretty">
            <p>{t("landing.features.story.shared")}</p>
            <p>{t("landing.features.story.tended")}</p>
          </div>
        </div>
      </Card>
    </section>
  );
}

function LandingSectionIntro({
  children,
  id,
  subtitle,
  title,
}: {
  children?: ReactNode;
  id: string;
  subtitle?: string;
  title: string;
}) {
  return (
    <div className={LANDING_SECTION_INTRO_CLASS}>
      <h2 id={id} className="font-display text-2xl font-medium text-foreground text-balance">
        {title}
      </h2>
      {subtitle ? (
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground text-pretty">{subtitle}</p>
      ) : null}
      {children}
    </div>
  );
}

function LandingPointCopy({ body, title }: { body: string; title: string }) {
  return (
    <>
      <h3 className="font-display text-lg font-medium text-foreground">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground text-pretty">{body}</p>
    </>
  );
}
