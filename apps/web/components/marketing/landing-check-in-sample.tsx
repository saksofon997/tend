"use client";

import { useI18n } from "@/lib/i18n/client";
import { WEEKDAY_TRANSLATION_KEYS } from "@/lib/i18n/labels";
import { cn } from "@/lib/utils";

export const SAMPLE_WALKS_BY_WEEKDAY = [
  { weekday: 1, count: 0 },
  { weekday: 2, count: 0 },
  { weekday: 3, count: 1 },
  { weekday: 4, count: 0 },
  { weekday: 5, count: 0 },
  { weekday: 6, count: 3 },
  { weekday: 0, count: 0 },
] as const;

export function LandingCheckInSample() {
  const { t } = useI18n();
  const walkDays = SAMPLE_WALKS_BY_WEEKDAY.filter((day) => day.count > 0);
  const totalWalks = walkDays.reduce((total, day) => total + day.count, 0);
  const mostWalksOnOneDay = Math.max(...walkDays.map((day) => day.count));
  const walkDaysText = walkDays
    .map((day) => `${t(WEEKDAY_TRANSLATION_KEYS[day.weekday])}: ${day.count}`)
    .join(", ");

  return (
    <article className="tend-thought-card mx-auto mt-8 max-w-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-display text-lg font-medium text-foreground">
          {t("landing.checkIn.sample.title")}
        </h3>
        <p className="text-xs text-muted-foreground">{t("landing.checkIn.sample.period")}</p>
      </div>

      <div
        role="img"
        aria-label={t("landing.checkIn.sample.stripLabel", { days: walkDaysText })}
        className="mt-4 grid grid-cols-7 gap-1 sm:gap-2"
      >
        {SAMPLE_WALKS_BY_WEEKDAY.map(({ weekday, count }) => (
          <div key={weekday} className="min-w-0 text-center">
            <div
              className={cn(
                "tend-thought-inset flex min-h-10 items-center justify-center border text-sm font-medium",
                count > 0
                  ? "border-[var(--tend-status-fresh)] bg-[var(--tend-status-fresh-bg)] text-[var(--tend-status-fresh)]"
                  : "border-border bg-muted/50",
              )}
            >
              {count > 0 ? count : null}
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              {t(WEEKDAY_TRANSLATION_KEYS[weekday]).slice(0, 3)}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-4 text-base leading-relaxed text-foreground text-pretty">
        {t("landing.checkIn.sample.observation", { count: mostWalksOnOneDay, total: totalWalks })}
      </p>
    </article>
  );
}
