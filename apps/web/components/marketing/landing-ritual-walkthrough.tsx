"use client";

import { HandsGivingIcon } from "@/components/tend/hands-giving-icon";
import { StatusBadge } from "@/components/tend/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { formatRelativeFromDays, formatRhythm } from "@/lib/design/relative-time";
import { useI18n } from "@/lib/i18n/client";
import { RHYTHM_TRANSLATION_KEYS } from "@/lib/i18n/labels";
import { RHYTHM_OPTIONS } from "@/lib/onboarding/constants";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/** Mirrors the "Call parents" row in the first hero preview image. */
export const LANDING_RITUAL_EXAMPLE = {
  rhythmDays: 14,
  daysSinceLastTended: 11,
  status: "getting_stale",
} as const;

export function LandingRitualWalkthrough() {
  const { locale, t } = useI18n();
  const { rhythmDays, daysSinceLastTended, status } = LANDING_RITUAL_EXAMPLE;
  const name = t("landing.ritual.name");

  return (
    <ol className="tend-thought-card mt-8 grid divide-y divide-border border border-border bg-card md:grid-cols-3 md:divide-x md:divide-y-0">
      <RitualStep
        number={1}
        title={t("landing.ritual.rhythm.title")}
        body={t("landing.ritual.rhythm.body")}
      >
        <p className="font-display text-lg font-medium text-foreground">{name}</p>
        <p className="sr-only">
          {t("items.add.rhythm.label")}: {t(RHYTHM_TRANSLATION_KEYS[rhythmDays])}
        </p>
        <div aria-hidden="true" className="mt-2 flex flex-wrap gap-1.5">
          {RHYTHM_OPTIONS.map((option) => (
            <span
              key={option.days}
              className={cn(
                "rounded-[var(--tend-radius-chip)] px-2.5 py-1 text-xs font-medium",
                option.days === rhythmDays
                  ? "tend-dew-selected"
                  : "tend-dew-soft text-muted-foreground",
              )}
            >
              {t(RHYTHM_TRANSLATION_KEYS[option.days])}
            </span>
          ))}
          <span className="tend-dew-soft rounded-[var(--tend-radius-chip)] px-2.5 py-1 text-xs font-medium text-muted-foreground">
            {t("items.add.rhythm.custom")}
          </span>
        </div>
      </RitualStep>

      <RitualStep
        number={2}
        title={t("landing.ritual.status.title")}
        body={t("landing.ritual.status.body")}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-lg font-medium text-foreground">{name}</p>
          <StatusBadge status={status} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {formatRelativeFromDays(daysSinceLastTended, { locale })}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{formatRhythm(rhythmDays, locale)}</p>
      </RitualStep>

      <RitualStep
        number={3}
        title={t("landing.ritual.tended.title")}
        body={t("landing.ritual.tended.body")}
      >
        <span aria-hidden="true" className={cn(buttonVariants({ size: "sm" }), "max-w-full")}>
          <HandsGivingIcon size={16} />
          {t("items.markTended")}
        </span>
        <div className="mt-3 border-t border-border pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-lg font-medium text-foreground">{name}</p>
            <StatusBadge status="fresh" />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {formatRelativeFromDays(0, { locale })}
          </p>
        </div>
      </RitualStep>
    </ol>
  );
}

function RitualStep({
  body,
  children,
  number,
  title,
}: {
  body: string;
  children: ReactNode;
  number: number;
  title: string;
}) {
  return (
    <li className="flex min-w-0 flex-col p-4 lg:p-6">
      <div className="flex items-baseline gap-2">
        <span aria-hidden="true" className="font-display text-lg font-medium text-primary">
          {number}.
        </span>
        <h3 className="font-display text-lg font-medium text-foreground text-balance">{title}</h3>
      </div>
      <p className="mt-2 mb-4 text-sm leading-relaxed text-muted-foreground text-pretty">{body}</p>
      <div className="tend-thought-inset mt-auto border border-border bg-[var(--tend-bg-muted)] p-3">
        {children}
      </div>
    </li>
  );
}
