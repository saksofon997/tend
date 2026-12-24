"use client";

import { Chip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/client";
import { RHYTHM_TRANSLATION_KEYS } from "@/lib/i18n/labels";
import {
  RHYTHM_MAX_DAYS,
  RHYTHM_MIN_DAYS,
  RHYTHM_OPTIONS,
  type RhythmOption,
  isPresetRhythm,
} from "@/lib/onboarding/constants";
import * as React from "react";

interface RhythmSelectProps {
  value: number;
  onChange: (days: number) => void;
  options?: RhythmOption[];
}

export function RhythmSelect({ value, onChange, options }: RhythmSelectProps) {
  const { t } = useI18n();
  const rhythmOptions = options ?? RHYTHM_OPTIONS;
  const [isCustomMode, setIsCustomMode] = React.useState(
    () => !isPresetRhythm(value, rhythmOptions),
  );
  const [customDaysInput, setCustomDaysInput] = React.useState(() => String(value));
  const previousValueRef = React.useRef(value);

  React.useEffect(() => {
    if (previousValueRef.current === value) {
      return;
    }

    previousValueRef.current = value;
    const custom = !isPresetRhythm(value, rhythmOptions);
    setIsCustomMode(custom);
    setCustomDaysInput(String(value));
  }, [value, rhythmOptions]);

  function selectPreset(days: number) {
    setIsCustomMode(false);
    onChange(days);
  }

  function selectCustom() {
    setIsCustomMode(true);
    setCustomDaysInput(String(value));
  }

  function handleCustomDaysChange(rawValue: string) {
    setCustomDaysInput(rawValue);

    const parsed = Number(rawValue);
    if (Number.isInteger(parsed) && parsed >= RHYTHM_MIN_DAYS && parsed <= RHYTHM_MAX_DAYS) {
      onChange(parsed);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <fieldset
        id="item-rhythm"
        aria-label={t("items.add.rhythm.label")}
        className="flex min-w-0 flex-wrap gap-2 border-0 p-0"
      >
        {rhythmOptions.map((option) => (
          <Chip
            key={option.days}
            selected={!isCustomMode && value === option.days}
            onClick={() => selectPreset(option.days)}
          >
            {RHYTHM_TRANSLATION_KEYS[option.days]
              ? t(RHYTHM_TRANSLATION_KEYS[option.days])
              : option.label}
          </Chip>
        ))}
        <Chip selected={isCustomMode} onClick={selectCustom}>
          {t("items.add.rhythm.custom")}
        </Chip>
      </fieldset>

      {isCustomMode ? (
        <div className="flex flex-col gap-1">
          <Input
            id="item-rhythm-custom"
            type="number"
            inputMode="numeric"
            min={RHYTHM_MIN_DAYS}
            max={RHYTHM_MAX_DAYS}
            step={1}
            className="w-32"
            value={customDaysInput}
            onChange={(event) => handleCustomDaysChange(event.target.value)}
            aria-label={t("items.add.rhythm.customLabel")}
          />
          <p className="text-sm text-muted-foreground">{t("items.add.rhythm.customHelper")}</p>
        </div>
      ) : null}
    </div>
  );
}
