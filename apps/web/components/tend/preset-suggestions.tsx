"use client";

import { LifeAreaChip } from "@/components/tend/life-area-chip";
import { Chip } from "@/components/ui/chip";
import { useI18n } from "@/lib/i18n/client";
import { LIFE_AREA_ORDER } from "@/lib/onboarding/constants";
import { cn } from "@/lib/utils";
import { PRESETS_BY_AREA } from "@tend/domain";
import type { LifeArea, TendPreset } from "@tend/domain";
import { useState } from "react";

interface PresetSuggestionsProps {
  onSelect: (preset: TendPreset) => void;
  selectedPresetName?: string;
  className?: string;
  id?: string;
}

export function PresetSuggestions({
  onSelect,
  selectedPresetName,
  className,
  id,
}: PresetSuggestionsProps) {
  const { t } = useI18n();
  const [selectedArea, setSelectedArea] = useState<Exclude<LifeArea, "personal">>("self_care");
  const presets = PRESETS_BY_AREA[selectedArea];

  return (
    <section
      id={id}
      className={cn(
        "tend-thought-card border border-[var(--tend-border-subtle)] bg-[var(--tend-bg-elevated)] p-4",
        className,
      )}
      aria-label={t("items.add.suggestions.label")}
    >
      <div className="mb-4">
        <p className="text-sm text-muted-foreground/90">{t("items.add.suggestions.hint")}</p>
      </div>

      <fieldset
        className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:flex-wrap"
        aria-label={t("items.add.lifeArea.label")}
      >
        {LIFE_AREA_ORDER.map((area) => (
          <LifeAreaChip
            key={area}
            area={area}
            selected={selectedArea === area}
            onClick={() => setSelectedArea(area)}
          />
        ))}
      </fieldset>

      <div className="flex flex-wrap gap-2">
        {presets.map((preset) => {
          const isSelected = selectedPresetName === preset.name;

          return (
            <Chip key={preset.name} selected={isSelected} onClick={() => onSelect(preset)}>
              {preset.name}
            </Chip>
          );
        })}
      </div>
    </section>
  );
}
