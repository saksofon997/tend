"use client";

import { LanguageSelect } from "@/components/layout/language-select";
import { SiteFooter } from "@/components/layout/site-footer";
import { TendLogoLink } from "@/components/layout/tend-logo-link";
import { TendSceneBackground } from "@/components/layout/tend-scene-background";
import { LandingCheckInSample } from "@/components/marketing/landing-check-in-sample";
import { LandingPromoPreview } from "@/components/marketing/landing-promo-preview";
import { Button } from "@/components/ui/button";
import { appUrl } from "@/lib/canonical-host";
import { useI18n } from "@/lib/i18n/client";
import Image from "next/image";
import Link from "next/link";

const VALUE_POINTS = [
  {
    titleKey: "landing.point.awareness.title",
    bodyKey: "landing.point.awareness.body",
  },
  {
    titleKey: "landing.point.life.title",
    bodyKey: "landing.point.life.body",
  },
  {
    titleKey: "landing.point.scan.title",
    bodyKey: "landing.point.scan.body",
  },
] as const;

const FEATURE_POINTS = [
  {
    titleKey: "landing.feature.friend.title",
    bodyKey: "landing.feature.friend.body",
  },
  {
    titleKey: "landing.feature.rhythm.title",
    bodyKey: "landing.feature.rhythm.body",
  },
  {
    titleKey: "landing.feature.tended.title",
    bodyKey: "landing.feature.tended.body",
  },
] as const;

export const LANDING_SECTION_CLASS = "mt-16 border-t border-border pt-10";
export const LANDING_SECTION_INTRO_CLASS =
  "mx-auto max-w-2xl rounded-xl bg-card px-5 py-4 text-center";
export const LANDING_POINT_GRID_CLASS = "mt-8 grid gap-6 sm:grid-cols-3";

export function LandingPage() {
  const { t } = useI18n();

  return (
    <div className="relative flex min-h-screen flex-col">
      <TendSceneBackground />
      <header className="tend-marketing-column relative z-10 flex items-center justify-between py-6">
        <TendLogoLink imageClassName="h-8 w-auto" priority />
        <div className="flex items-center gap-2">
          <LanguageSelect id="landing-language" />
          <Button variant="ghost" size="sm" asChild>
            <Link href={appUrl("/login")}>{t("landing.signIn")}</Link>
          </Button>
        </div>
      </header>

      <main className="tend-marketing-column relative z-10 flex flex-1 flex-col pb-12 pt-4 lg:pt-10">
        <section className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-12 xl:gap-16">
          <div className="max-w-xl">
            <p className="text-sm font-medium text-primary">{t("landing.eyebrow")}</p>
            <h1 className="mt-3 font-display text-[length:var(--tend-text-2xl)] font-medium leading-tight text-balance text-foreground sm:text-[length:var(--tend-text-3xl)]">
              {t("landing.title")}
            </h1>
            <p className="mt-4 max-w-prose text-base leading-relaxed text-muted-foreground text-pretty">
              {t("landing.subtitle")}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button size="lg" asChild>
                <Link href={appUrl("/register")}>{t("landing.createAccount")}</Link>
              </Button>
              <Button variant="secondary" size="lg" asChild>
                <Link href={appUrl("/login")}>{t("landing.signIn")}</Link>
              </Button>
            </div>
          </div>

          <div className="w-full min-w-0">
            <LandingPromoPreview />
          </div>
        </section>

        <section aria-labelledby="landing-how-it-works-title" className={LANDING_SECTION_CLASS}>
          <LandingSectionIntro id="landing-how-it-works-title" title={t("landing.howItWorks")} />
          <div className={LANDING_POINT_GRID_CLASS}>
            {VALUE_POINTS.map((point) => (
              <LandingPoint
                key={point.titleKey}
                title={t(point.titleKey)}
                body={t(point.bodyKey)}
              />
            ))}
          </div>
        </section>

        <section aria-labelledby="landing-features-title" className={LANDING_SECTION_CLASS}>
          <LandingSectionIntro
            id="landing-features-title"
            title={t("landing.features.title")}
            subtitle={t("landing.features.subtitle")}
          />
          <div className="mx-auto mt-8 w-full max-w-[26rem] overflow-hidden rounded-lg border border-border bg-card shadow-sm">
            <Image
              src="/promo/tend-friend.png"
              alt={t("landing.features.imageAlt")}
              width={1448}
              height={1086}
              sizes="(max-width: 640px) 100vw, 26rem"
              className="h-full w-full object-cover"
            />
          </div>
          <div className={LANDING_POINT_GRID_CLASS}>
            {FEATURE_POINTS.map((point) => (
              <LandingPoint
                key={point.titleKey}
                title={t(point.titleKey)}
                body={t(point.bodyKey)}
              />
            ))}
          </div>
        </section>

        <section aria-labelledby="landing-check-in-title" className={LANDING_SECTION_CLASS}>
          <LandingSectionIntro
            id="landing-check-in-title"
            title={t("landing.checkIn.title")}
            subtitle={t("landing.checkIn.subtitle")}
          />
          <LandingCheckInSample />
        </section>
      </main>

      <div className="relative z-10">
        <SiteFooter />
      </div>
    </div>
  );
}

function LandingSectionIntro({
  id,
  subtitle,
  title,
}: {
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

function LandingPoint({ body, title }: { body: string; title: string }) {
  return (
    <article className="tend-thought-card min-w-0 border border-border bg-card p-4">
      <LandingPointCopy body={body} title={title} />
    </article>
  );
}
