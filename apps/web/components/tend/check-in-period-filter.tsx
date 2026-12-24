"use client";

import { useI18n } from "@/lib/i18n/client";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";
import { CHECK_IN_PERIODS, type CheckInPeriod } from "@tend/domain";

const PERIOD_LABEL_KEYS: Record<CheckInPeriod, TranslationKey> = {
  week: "checkIn.period.week",
  month: "checkIn.period.month",
  ninety: "checkIn.period.ninety",
  all: "checkIn.period.all",
};

interface CheckInPeriodFilterProps {
  period: CheckInPeriod;
  onChange: (period: CheckInPeriod) => void;
}

export function CheckInPeriodFilter({ period, onChange }: CheckInPeriodFilterProps) {
  const { t } = useI18n();

  return (
    <div
      className="tend-dew-soft grid grid-cols-4 gap-1 rounded-[var(--tend-radius-chip)] p-1 sm:max-w-md"
      role="tablist"
      aria-label={t("checkIn.period.label")}
    >
      {CHECK_IN_PERIODS.map((entry) => {
        const selected = entry === period;
        return (
          <button
            key={entry}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(entry)}
            className={cn(
              "min-h-10 rounded-[0.875rem] border border-transparent px-1 text-[0.8125rem] font-medium transition-colors duration-[var(--tend-duration-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected ? "tend-dew-selected" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t(PERIOD_LABEL_KEYS[entry])}
          </button>
        );
      })}
    </div>
  );
}
