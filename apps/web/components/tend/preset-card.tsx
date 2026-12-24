"use client";

import { TypeBadge } from "@/components/tend/type-badge";
import { Card } from "@/components/ui/card";
import { formatRhythm } from "@/lib/design/relative-time";
import { useI18n } from "@/lib/i18n/client";
import type { TendItemType } from "@tend/domain";
import { Repeat } from "lucide-react";

interface PresetCardProps {
  name: string;
  type: TendItemType;
  rhythmDays: number;
  onSelect: () => void;
}

export function PresetCard({ name, type, rhythmDays, onSelect }: PresetCardProps) {
  const { locale } = useI18n();

  return (
    <button type="button" onClick={onSelect} className="w-full text-left">
      <Card className="transition-colors duration-[var(--tend-duration-fast)] hover:bg-[var(--tend-bg-subtle)]">
        <div className="flex flex-col gap-2 p-4">
          <p className="text-pretty break-words font-display text-lg font-medium text-foreground">
            {name}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <TypeBadge type={type} />
            <span className="inline-flex items-center gap-1.5">
              <Repeat className="size-3.5" aria-hidden />
              {formatRhythm(rhythmDays, locale)}
            </span>
          </div>
        </div>
      </Card>
    </button>
  );
}
