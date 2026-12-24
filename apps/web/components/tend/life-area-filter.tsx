"use client";

import { LifeAreaChip } from "@/components/tend/life-area-chip";
import { useI18n } from "@/lib/i18n/client";
import type { LifeArea } from "@tend/domain";

interface LifeAreaFilterProps {
  areas: LifeArea[];
  selected: LifeArea | null;
  onChange: (area: LifeArea | null) => void;
}

export function LifeAreaFilter({ areas, selected, onChange }: LifeAreaFilterProps) {
  const { t } = useI18n();

  if (areas.length < 2 && selected === null) {
    return null;
  }

  return (
    <fieldset className="-mx-4 mb-6 min-w-0 border-0 p-0">
      <legend className="sr-only">{t("filter.byArea.legend")}</legend>
      <div className="flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] md:flex-wrap">
        <LifeAreaChip area="all" selected={selected === null} onClick={() => onChange(null)} />
        {areas.map((area) => (
          <LifeAreaChip
            key={area}
            area={area}
            selected={selected === area}
            onClick={() => onChange(area)}
          />
        ))}
      </div>
    </fieldset>
  );
}
