"use client";

import { DatePickerField } from "@/components/forms/date-picker-field";
import { FormField } from "@/components/forms/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { formatDatePickerLabel } from "@/lib/design/relative-time";
import { useI18n } from "@/lib/i18n/client";
import type { TendEventResponse } from "@/lib/items/serialize";
import { isoToDateInputValue, todayDateInputValue } from "@/lib/onboarding/constants";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

interface TendEventRowProps {
  timeZone: string;
  event: TendEventResponse;
  onUpdate: (eventId: string, tendedOn: string) => Promise<void>;
  onDelete: (eventId: string) => Promise<void>;
}

export function TendEventRow({ event, timeZone, onUpdate, onDelete }: TendEventRowProps) {
  const { locale, t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [chosenDate, setChosenDate] = useState<string | null>(null);
  const tendedDate = isoToDateInputValue(event.tendedAt, timeZone);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleEdit() {
    setChosenDate(null);
    setEditing(true);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);

    try {
      if (chosenDate) {
        await onUpdate(event.id, chosenDate);
      }
      setEditing(false);
    } catch {
      setError(t("errors.activity.update"));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (
      !window.confirm(
        `${t("activity.event.confirmRemove.title")} ${t("activity.event.confirmRemove.message")}`,
      )
    ) {
      return;
    }

    setDeleting(true);
    setError(null);

    try {
      await onDelete(event.id);
    } catch {
      setError(t("errors.activity.delete"));
      setDeleting(false);
    }
  }

  function handleCancel() {
    setEditing(false);
    setError(null);
  }

  return (
    <li className={editing ? "p-4" : "py-0.5 pl-4 pr-1"}>
      {editing ? (
        <div className="flex flex-col gap-3">
          <FormField id={`event-date-${event.id}`} label={t("activity.event.tendedOn")}>
            <DatePickerField
              id={`event-date-${event.id}`}
              value={chosenDate ?? tendedDate}
              onChange={setChosenDate}
              max={todayDateInputValue(timeZone)}
            />
          </FormField>

          {error ? (
            <Alert variant="error">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={handleSave} disabled={saving}>
              {saving ? t("common.saving") : t("activity.event.saveDate")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleCancel}
              disabled={saving}
            >
              {t("common.cancel")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <time className="text-sm text-foreground" dateTime={event.tendedAt}>
            {formatDatePickerLabel(tendedDate, locale)}
          </time>

          <div className="flex items-center ">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={handleEdit}
              disabled={deleting}
              aria-label={t("activity.event.edit")}
            >
              <Pencil className="h-4 w-4" aria-hidden />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={handleDelete}
              disabled={deleting}
              aria-label={t("activity.event.remove")}
            >
              {deleting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <Trash2 className="h-4 w-4" aria-hidden />
              )}
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
