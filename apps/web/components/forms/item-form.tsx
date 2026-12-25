"use client";

import { DatePickerField } from "@/components/forms/date-picker-field";
import { FormField } from "@/components/forms/form-field";
import { RhythmSelect } from "@/components/forms/rhythm-select";
import { TypeSelector } from "@/components/forms/type-selector";
import { LifeAreaChip } from "@/components/tend/life-area-chip";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { validateItemForm } from "@/lib/forms/item-form-validation";
import { useI18n } from "@/lib/i18n/client";
import { ITEM_NAME_MAX_LENGTH } from "@/lib/items/constants";
import { LIFE_AREA_ORDER, todayDateInputValue } from "@/lib/onboarding/constants";
import { cn } from "@/lib/utils";
import type { LifeArea, TendItemType } from "@tend/domain";
import { ChevronDown } from "lucide-react";
import * as React from "react";

export interface ItemFormValues {
  name: string;
  type: TendItemType;
  rhythmDays: number;
  lifeArea: LifeArea | null;
  lastTendedDate: string;
  /** Only set when a day was picked, so an untouched date is never saved again. */
  chosenTendedDate?: string;
  sharedWithEmail: string;
}

interface ItemFormProps {
  /** Zone that decides today's date: the account's, or the one onboarding is about to save. */
  timeZone: string;
  initial?: Partial<ItemFormValues>;
  onSubmit: (values: ItemFormValues) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
  error?: string | null;
  submitting?: boolean;
  /** Keeps area, last tended, and sharing folded away until asked for. */
  foldOptional?: boolean;
}

export function ItemForm({
  timeZone,
  initial,
  onSubmit,
  onCancel,
  submitLabel,
  error,
  submitting = false,
  foldOptional = false,
}: ItemFormProps) {
  const { locale, t } = useI18n();
  const todayDate = todayDateInputValue(timeZone);
  const [name, setName] = React.useState(() =>
    (initial?.name ?? "").slice(0, ITEM_NAME_MAX_LENGTH),
  );
  const [type, setType] = React.useState<TendItemType>(initial?.type ?? "want");
  const [rhythmDays, setRhythmDays] = React.useState(initial?.rhythmDays ?? 7);
  const [lifeArea, setLifeArea] = React.useState<LifeArea | null>(initial?.lifeArea ?? null);
  const [chosenDate, setChosenDate] = React.useState<string>();
  const lastTendedDate = chosenDate ?? initial?.lastTendedDate ?? todayDate;
  const [sharedWithEmail, setSharedWithEmail] = React.useState(initial?.sharedWithEmail ?? "");
  const [optionalOpen, setOptionalOpen] = React.useState(!foldOptional);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const values = {
      name,
      type,
      rhythmDays,
      lifeArea,
      lastTendedDate,
      chosenTendedDate: chosenDate,
      sharedWithEmail,
    };
    const validationErrors = validateItemForm(values, todayDate, locale);

    if (validationErrors) {
      setFieldErrors(validationErrors);
      return;
    }

    setFieldErrors({});
    await onSubmit(values);
  }

  return (
    <form method="post" onSubmit={handleSubmit} className="flex flex-col gap-5">
      <FormField
        id="item-name"
        label={t("items.add.name.label")}
        required
        error={fieldErrors.name}
        counter={{ length: name.length, max: ITEM_NAME_MAX_LENGTH }}
      >
        <Input
          placeholder={t("items.add.name.placeholder")}
          id="item-name"
          value={name}
          onChange={(event) => setName(event.target.value.slice(0, ITEM_NAME_MAX_LENGTH))}
          maxLength={ITEM_NAME_MAX_LENGTH}
          aria-invalid={Boolean(fieldErrors.name)}
          aria-describedby={
            fieldErrors.name ? "item-name-error item-name-counter" : "item-name-counter"
          }
          required
        />
      </FormField>

      <FormField id="item-type" label={t("items.add.type.label")}>
        <TypeSelector value={type} onChange={setType} />
      </FormField>

      <FormField
        id="item-rhythm"
        label={t("items.add.rhythm.label")}
        error={fieldErrors.rhythmDays}
      >
        <RhythmSelect value={rhythmDays} onChange={setRhythmDays} />
      </FormField>

      {foldOptional ? (
        <button
          type="button"
          aria-expanded={optionalOpen}
          onClick={() => setOptionalOpen((open) => !open)}
          className="-my-2 flex min-h-11 items-center gap-1.5 self-start rounded-md text-sm font-medium text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {t("items.add.moreOptions")}
          <ChevronDown
            className={cn(
              "size-4 transition-transform duration-[var(--tend-duration-fast)] motion-reduce:transition-none",
              optionalOpen && "rotate-180",
            )}
            strokeWidth={1.5}
            aria-hidden
          />
        </button>
      ) : null}

      {optionalOpen ? (
        <>
          <FormField
            id="item-last-tended"
            label={t("items.add.lastTended.label")}
            error={fieldErrors.lastTendedDate}
          >
            <DatePickerField
              id="item-last-tended"
              value={lastTendedDate}
              onChange={setChosenDate}
              max={todayDate}
              invalid={Boolean(fieldErrors.lastTendedDate)}
            />
          </FormField>

          <FormField
            id="item-life-area"
            label={t("items.add.lifeArea.label")}
            helper={t("items.add.lifeArea.helper")}
          >
            <fieldset
              id="item-life-area"
              aria-label={t("items.add.lifeArea.label")}
              className="mt-1 flex min-w-0 flex-wrap gap-2 border-0 p-0"
            >
              <LifeAreaChip
                area="none"
                selected={lifeArea === null}
                onClick={() => setLifeArea(null)}
              />
              {LIFE_AREA_ORDER.map((area) => (
                <LifeAreaChip
                  key={area}
                  area={area}
                  selected={lifeArea === area}
                  onClick={() => setLifeArea(area)}
                />
              ))}
            </fieldset>
          </FormField>

          <FormField
            id="item-shared-with"
            label={t("items.add.sharedWith.label")}
            helper={t("items.add.sharedWith.helper")}
            error={fieldErrors.sharedWithEmail}
          >
            <Input
              id="item-shared-with"
              type="email"
              value={sharedWithEmail}
              onChange={(event) => setSharedWithEmail(event.target.value)}
              placeholder={t("items.add.sharedWith.placeholder")}
              aria-invalid={Boolean(fieldErrors.sharedWithEmail)}
            />
          </FormField>
        </>
      ) : null}

      {error ? (
        <Alert variant="error">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={submitting} className="min-h-11 flex-1 sm:flex-none">
          {submitting ? t("common.saving") : (submitLabel ?? t("common.save"))}
        </Button>
        {onCancel ? (
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={submitting}
            className="min-h-11"
          >
            {t("common.back")}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
