"use client";

import { MarkTendedButton } from "@/components/tend/mark-tended-button";
import { RelativeTime } from "@/components/tend/relative-time";
import { SharedWithBadge } from "@/components/tend/shared-with-badge";
import { StatusBadge } from "@/components/tend/status-badge";
import { TypeBadge } from "@/components/tend/type-badge";
import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import { formatRhythm } from "@/lib/design/relative-time";
import { useI18n } from "@/lib/i18n/client";
import { LIFE_AREA_TRANSLATION_KEYS } from "@/lib/i18n/labels";
import { cn } from "@/lib/utils";
import type { LifeArea, TendItemType, TendStatus } from "@tend/domain";
import { Clock3, Leaf, Repeat } from "lucide-react";
import Link from "next/link";

export interface TendItemCardData {
  id: string;
  name: string;
  type: TendItemType;
  status: TendStatus;
  lastTendedAt: string | null;
  daysSinceLastTended?: number | null;
  rhythmDays: number;
  lifeArea?: LifeArea | null;
  sharedWith?: { displayName: string } | null;
}

interface TendItemCardProps extends TendItemCardData {
  onTend?: (id: string) => Promise<void>;
  subdued?: boolean;
}

export function TendItemCard({
  id,
  name,
  type,
  status,
  lastTendedAt,
  daysSinceLastTended,
  rhythmDays,
  lifeArea,
  sharedWith,
  onTend,
  subdued = false,
}: TendItemCardProps) {
  const { locale, t } = useI18n();
  const isMustAttention = type === "must" && status === "needs_attention";
  const badgeClassName = isMustAttention ? "bg-[var(--tend-bg-raised)]" : undefined;

  return (
    <Card
      className={cn(
        "overflow-hidden transition-colors duration-[var(--tend-duration-normal)] hover:bg-[var(--tend-bg-subtle)]",
        isMustAttention &&
          "border-l-4 border-l-[var(--tend-type-must-border)] bg-[var(--tend-type-must-bg)]",
        subdued && "opacity-85",
      )}
    >
      <CardHeader className="gap-3 p-4 pb-3">
        <Link
          href={`/items/${id}`}
          className="min-w-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <p className="text-pretty break-words font-display text-xl font-medium text-foreground">
            {name}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <TypeBadge type={type} className={badgeClassName} />
            {sharedWith ? <SharedWithBadge displayName={sharedWith.displayName} /> : null}
          </div>
          <ul className="mt-3 flex flex-col gap-1.5 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <Clock3 className="size-3.5 shrink-0" aria-hidden />
              <RelativeTime
                date={lastTendedAt}
                daysSince={daysSinceLastTended}
                prefix={t("items.lastActivityPrefix")}
              />
            </li>
            <li className="flex items-center gap-2">
              <Repeat className="size-3.5 shrink-0" aria-hidden />
              <span>{formatRhythm(rhythmDays, locale)}</span>
            </li>
            {lifeArea ? (
              <li className="flex items-center gap-2">
                <Leaf className="size-3.5 shrink-0" aria-hidden />
                <span>{t(LIFE_AREA_TRANSLATION_KEYS[lifeArea])}</span>
              </li>
            ) : null}
          </ul>
        </Link>
      </CardHeader>

      <CardFooter className="justify-between gap-2 p-4 pt-0">
        <StatusBadge status={status} className={badgeClassName} />
        {onTend ? <MarkTendedButton itemId={id} onTend={onTend} size="sm" /> : null}
      </CardFooter>
    </Card>
  );
}
