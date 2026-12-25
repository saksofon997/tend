"use client";

import { LifeAreaTile } from "@/components/tend/life-area-tile";
import type { TendItemCardData } from "@/components/tend/tend-item-card";
import { TendItemMeta } from "@/components/tend/tend-item-meta";
import { Card } from "@/components/ui/card";
import { formatRelativeFromDays } from "@/lib/design/relative-time";
import { useI18n } from "@/lib/i18n/client";

export const LANDING_EXAMPLE_ITEM = {
  type: "want",
  status: "needs_attention",
  daysSinceLastTended: 9,
  rhythmDays: 7,
  lifeArea: "health",
} as const satisfies Omit<TendItemCardData, "id" | "name">;

export function LandingHomeExample() {
  const { locale, t } = useI18n();
  const { type, status, daysSinceLastTended, rhythmDays, lifeArea } = LANDING_EXAMPLE_ITEM;

  return (
    <figure
      aria-labelledby="landing-example-label"
      className="tend-thought-card max-w-xl border-border bg-background p-4 shadow-[var(--tend-shadow-sm)] sm:p-5 lg:max-w-none"
    >
      <figcaption id="landing-example-label" className="text-sm text-muted-foreground">
        {t("landing.example.label")}
      </figcaption>

      <div className="mb-2 mt-3 flex items-center gap-2">
        <p className="font-display text-xl font-medium text-foreground">
          {t("sections.needsAttention")}
        </p>
        <span className="rounded-full bg-card px-2 py-0.5 text-xs text-muted-foreground">1</span>
      </div>

      <Card className="flex items-center gap-3 p-4">
        <LifeAreaTile area={lifeArea} status={status} />
        <div className="min-w-0 flex-1">
          <p className="text-pretty break-words font-display text-lg font-medium leading-snug text-foreground">
            {t("landing.example.item")}
          </p>
          <TendItemMeta
            type={type}
            daysSinceLastTended={daysSinceLastTended}
            rhythmDays={rhythmDays}
          />
        </div>
      </Card>

      <div className="mt-4 text-sm leading-relaxed">
        <p className="font-medium text-foreground">{t("landing.example.reason.title")}</p>
        <p className="text-pretty text-muted-foreground">
          {t("landing.example.reason.body", {
            lastTended: formatRelativeFromDays(daysSinceLastTended, { locale }),
          })}
        </p>
      </div>
    </figure>
  );
}
