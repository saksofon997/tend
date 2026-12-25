"use client";

import { DatePickerField } from "@/components/forms/date-picker-field";
import { FormField } from "@/components/forms/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ActivityEntryResponse } from "@/lib/activity/serialize";
import { formatDatePickerLabel } from "@/lib/design/relative-time";
import { useI18n } from "@/lib/i18n/client";
import { isoToDateInputValue, todayDateInputValue } from "@/lib/onboarding/constants";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface ActivityListItemProps {
  timeZone: string;
  entry: ActivityEntryResponse;
  onUpdate: (eventId: string, tendedOn: string) => Promise<void>;
  onDelete: (eventId: string) => Promise<void>;
}

export function ActivityListItem({ entry, timeZone, onUpdate, onDelete }: ActivityListItemProps) {
  const { locale, t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [chosenDate, setChosenDate] = useState<string | null>(null);
  const tendedDate = isoToDateInputValue(entry.tendedAt, timeZone);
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
        await onUpdate(entry.id, chosenDate);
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
      await onDelete(entry.id);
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
    <li className="rounded-lg border border-border bg-card px-4 py-3 transition-colors hover:bg-[var(--tend-bg-muted)]/30">
      {editing ? (
        <div className="flex flex-col gap-3">
          <p className="break-words text-sm font-medium text-foreground">{entry.itemName}</p>

          <FormField id={`activity-date-${entry.id}`} label={t("activity.event.tendedOn")}>
            <DatePickerField
              id={`activity-date-${entry.id}`}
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
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <Link
              href={`/items/${entry.itemId}`}
              className="block break-words font-medium text-foreground hover:text-primary hover:underline"
            >
              {entry.itemName}
            </Link>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t(entry.itemType === "must" ? "type.must" : "type.want")}
            </p>
            <time className="mt-0.5 block text-sm text-muted-foreground" dateTime={entry.tendedAt}>
              {formatDatePickerLabel(tendedDate, locale)}
            </time>
          </div>

          <div className="flex shrink-0 items-center gap-1 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleEdit}
              disabled={deleting}
              aria-label={t("activity.event.editForItem", { name: entry.itemName })}
            >
              <Pencil className="h-4 w-4" aria-hidden />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleDelete}
              disabled={deleting}
              aria-label={t("activity.event.removeForItem", { name: entry.itemName })}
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
