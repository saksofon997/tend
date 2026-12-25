"use client";

import { SharedWithBadge } from "@/components/tend/shared-with-badge";
import { TypeBadge } from "@/components/tend/type-badge";
import {
  formatRelativeFromDays,
  formatRelativeShort,
  formatRhythm,
} from "@/lib/design/relative-time";
import { useI18n } from "@/lib/i18n/client";
import type { TendItemType } from "@tend/domain";
import { Clock3, Repeat } from "lucide-react";

interface TendItemMetaProps {
  type: TendItemType;
  daysSinceLastTended: number | null;
  rhythmDays: number;
  sharedWith?: { displayName: string } | null;
  typeClassName?: string;
}

export function TendItemMeta({
  type,
  daysSinceLastTended,
  rhythmDays,
  sharedWith,
  typeClassName,
}: TendItemMetaProps) {
  const { locale } = useI18n();

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[0.8125rem] text-muted-foreground md:gap-x-3 md:text-sm">
      <TypeBadge type={type} className={typeClassName} />
      <span className="inline-flex items-center gap-1">
        <Clock3 className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
        <span className="sr-only">{formatRelativeFromDays(daysSinceLastTended, { locale })}</span>
        <span aria-hidden>{formatRelativeShort(daysSinceLastTended, locale)}</span>
      </span>
      <span className="inline-flex items-center gap-1">
        <Repeat className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
        {formatRhythm(rhythmDays, locale)}
      </span>
      {sharedWith ? <SharedWithBadge displayName={sharedWith.displayName} /> : null}
    </div>
  );
}
