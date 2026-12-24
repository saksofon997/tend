"use client";

import { ItemForm, type ItemFormValues } from "@/components/forms/item-form";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { ItemTendCalendar } from "@/components/tend/item-tend-calendar";
import { MarkTendedButton } from "@/components/tend/mark-tended-button";
import { RelativeTime } from "@/components/tend/relative-time";
import { SharedWithBadge } from "@/components/tend/shared-with-badge";
import { StatusBadge } from "@/components/tend/status-badge";
import { TendEventRow } from "@/components/tend/tend-event-row";
import { TypeBadge } from "@/components/tend/type-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { formatDateInSentence, formatRhythm } from "@/lib/design/relative-time";
import { useI18n } from "@/lib/i18n/client";
import { LIFE_AREA_TRANSLATION_KEYS } from "@/lib/i18n/labels";
import type {
  ItemRegularityResponse,
  ItemResponse,
  TendEventResponse,
} from "@/lib/items/serialize";
import { dateInputToIso } from "@/lib/onboarding/constants";
import { cn } from "@/lib/utils";
import { calendarDateParts, calendarDateString, serbianDayForms } from "@tend/domain";
import { Clock3, Leaf, Repeat } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

interface ItemDetailViewProps {
  user: { displayName: string };
  initialItem: ItemResponse;
  initialEvents: TendEventResponse[];
  initialRegularity: ItemRegularityResponse;
  timeZone: string;
}

export function ItemDetailView({
  user,
  initialItem,
  initialEvents,
  initialRegularity,
  timeZone,
}: ItemDetailViewProps) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const [item, setItem] = useState(initialItem);
  const [events, setEvents] = useState(initialEvents);
  const [regularity, setRegularity] = useState(initialRegularity);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const today = calendarDateString(new Date(), timeZone);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const { year, month } = calendarDateParts(today);
    return { year, month };
  });
  const [selectedDate, setSelectedDate] = useState<string | null>(today);

  const isMustAttention = item.type === "must" && item.status === "needs_attention";
  const badgeClassName = isMustAttention ? "bg-[var(--tend-bg-raised)]" : undefined;
  const tendedDates = useMemo(() => new Set(regularity.tendedDates), [regularity.tendedDates]);

  async function refreshDetail() {
    const detailResponse = await fetch(`/api/v1/items/${item.id}`);
    if (!detailResponse.ok) {
      setError(t("errors.item.update"));
      return;
    }

    const detail = (await detailResponse.json()) as {
      item: ItemResponse;
      recentEvents: TendEventResponse[];
      regularity: ItemRegularityResponse;
    };
    setItem(detail.item);
    setEvents(detail.recentEvents);
    setRegularity(detail.regularity);
  }

  async function handleTend(itemId: string) {
    setError(null);

    const response = await fetch(`/api/v1/items/${itemId}/tend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    if (!response.ok) {
      setError(t("errors.item.markDetail"));
      return;
    }

    await refreshDetail();
    router.refresh();
  }

  async function handleEditSubmit(values: ItemFormValues) {
    if (!values.name.trim()) {
      setError(t("errors.item.nameRequired"));
      return;
    }

    setSubmitting(true);
    setError(null);

    const response = await fetch(`/api/v1/items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: values.name.trim(),
        type: values.type,
        rhythmDays: values.rhythmDays,
        lifeArea: values.lifeArea,
        lastTendedAt: dateInputToIso(values.lastTendedDate),
        sharedWithEmail: values.sharedWithEmail.trim() || null,
      }),
    });

    if (!response.ok) {
      const body = (await response.json()) as { error?: string };
      setError(body.error ?? t("errors.item.update"));
      setSubmitting(false);
      return;
    }

    setEditing(false);
    setSubmitting(false);
    await refreshDetail();
    router.refresh();
  }

  async function handleDelete() {
    setDeleting(true);
    setError(null);

    let response: Response;
    try {
      response = await fetch(`/api/v1/items/${item.id}?confirm=true`, {
        method: "DELETE",
      });
    } catch {
      setError(t("errors.item.delete"));
      setDeleteConfirmOpen(false);
      setDeleting(false);
      return;
    }

    if (!response.ok) {
      setError(t("errors.item.delete"));
      setDeleteConfirmOpen(false);
      setDeleting(false);
      return;
    }

    setDeleteConfirmOpen(false);
    router.push("/");
    router.refresh();
  }

  async function handleEventUpdate(eventId: string, tendedAt: string) {
    const response = await fetch(`/api/v1/activity/${eventId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tendedAt }),
    });

    if (!response.ok) {
      throw new Error(t("errors.activity.update"));
    }

    await refreshDetail();
    router.refresh();
  }

  async function handleEventDelete(eventId: string) {
    const response = await fetch(`/api/v1/activity/${eventId}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      throw new Error(t("errors.activity.delete"));
    }

    await refreshDetail();
    router.refresh();
  }

  function regularityCopy() {
    const lines: string[] = [];

    if (regularity.tendedDaysThisMonth === 0) {
      lines.push(t("items.detail.regularity.thisMonthNone"));
    } else if (regularity.tendedDaysThisMonth === 1) {
      lines.push(t("items.detail.regularity.thisMonthOne"));
    } else {
      lines.push(
        t("items.detail.regularity.thisMonth", {
          count: regularity.tendedDaysThisMonth,
          ...serbianDayForms(regularity.tendedDaysThisMonth),
        }),
      );
    }

    if (regularity.typicalGapDays === 1) {
      lines.push(t("items.detail.regularity.typicalGapOne"));
    } else if (regularity.typicalGapDays !== null) {
      lines.push(
        t("items.detail.regularity.typicalGap", {
          days: regularity.typicalGapDays,
          ...serbianDayForms(regularity.typicalGapDays),
        }),
      );
    }

    if (regularity.tendedDayCount === 1) {
      lines.push(t("items.detail.regularity.daysTendedOne"));
    } else if (regularity.tendedDayCount > 1) {
      lines.push(
        t("items.detail.regularity.daysTended", {
          count: regularity.tendedDayCount,
          ...serbianDayForms(regularity.tendedDayCount),
        }),
      );
    }

    return lines;
  }

  return (
    <AppShell user={user} activePath="/">
      <PageHeader
        title={item.name}
        subtitle={t("items.detail.subtitle")}
        action={
          <Button asChild variant="secondary">
            <Link href="/">{t("items.detail.backHome")}</Link>
          </Button>
        }
      />

      {error ? (
        <Alert variant="error" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {editing ? (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>{t("items.edit.title")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ItemForm
              initial={{
                name: item.name,
                type: item.type,
                rhythmDays: item.rhythmDays,
                lifeArea: item.lifeArea,
                lastTendedDate: item.lastTendedAt
                  ? calendarDateString(new Date(item.lastTendedAt), timeZone)
                  : today,
                sharedWithEmail: item.sharedWith?.email ?? "",
              }}
              onSubmit={handleEditSubmit}
              onCancel={() => {
                setEditing(false);
                setError(null);
              }}
              submitLabel={t("items.edit.save")}
              submitting={submitting}
            />
            {item.canDelete ? (
              <div className="mt-6 border-t border-border pt-5">
                <p className="mb-3 text-sm text-muted-foreground">
                  {t("items.delete.description")}
                </p>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => setDeleteConfirmOpen(true)}
                  disabled={submitting || deleting}
                >
                  {deleting ? t("items.delete.deleting") : t("items.delete.action")}
                </Button>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <Card
          className={cn(
            "mb-8",
            isMustAttention &&
              "border-l-4 border-l-[var(--tend-type-must-border)] bg-[var(--tend-type-must-bg)]",
          )}
        >
          <CardHeader className="gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <TypeBadge type={item.type} className={badgeClassName} />
                {item.sharedWith ? (
                  <SharedWithBadge displayName={item.sharedWith.displayName} />
                ) : null}
                <StatusBadge status={item.status} className={badgeClassName} />
              </div>
              <ul className="flex flex-col gap-1.5 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Repeat className="size-3.5 shrink-0" aria-hidden />
                  <span>{formatRhythm(item.rhythmDays, locale)}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Clock3 className="size-3.5 shrink-0" aria-hidden />
                  <RelativeTime date={item.lastTendedAt} daysSince={item.daysSinceLastTended} />
                </li>
                {item.lifeArea ? (
                  <li className="flex items-center gap-2">
                    <Leaf className="size-3.5 shrink-0" aria-hidden />
                    <span>{t(LIFE_AREA_TRANSLATION_KEYS[item.lifeArea])}</span>
                  </li>
                ) : null}
              </ul>
            </div>
            <MarkTendedButton itemId={item.id} onTend={handleTend} />
          </CardHeader>
          <CardContent>
            <Button type="button" variant="secondary" onClick={() => setEditing(true)}>
              {t("items.detail.editAction")}
            </Button>
          </CardContent>
        </Card>
      )}

      <section aria-labelledby="item-calendar-heading" className="mb-8">
        <div className="mb-4 flex flex-col gap-1">
          <h2
            id="item-calendar-heading"
            className="font-display text-xl font-medium text-foreground"
          >
            {t("items.detail.calendar.title")}
          </h2>
          <p className="text-sm text-muted-foreground">{t("items.detail.calendar.description")}</p>
        </div>
        <Card>
          <CardContent className="flex flex-col gap-4 p-4">
            <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
              {regularityCopy().map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <ItemTendCalendar
              year={visibleMonth.year}
              month={visibleMonth.month}
              selectedDate={selectedDate}
              today={today}
              tendedDates={tendedDates}
              onSelect={setSelectedDate}
              onMonthChange={setVisibleMonth}
            />
            {selectedDate ? (
              <p className="text-sm text-muted-foreground">
                {tendedDates.has(selectedDate)
                  ? t("items.detail.calendar.selectedTended", {
                      date: formatDateInSentence(selectedDate, locale),
                    })
                  : t("items.detail.calendar.selectedEmpty", {
                      date: formatDateInSentence(selectedDate, locale),
                    })}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="recent-events-heading">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
          <h2
            id="recent-events-heading"
            className="font-display text-xl font-medium text-foreground"
          >
            {t("items.detail.recentEvents.title")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("items.detail.recentEvents.description")}
          </p>
        </div>

        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("items.detail.noEvents")}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {events.map((event) => (
              <TendEventRow
                key={event.id}
                event={event}
                onUpdate={handleEventUpdate}
                onDelete={handleEventDelete}
              />
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={deleteConfirmOpen}
        title={t("items.delete.confirmTitle")}
        description={t("items.delete.description")}
        confirmLabel={t("items.delete.confirm")}
        cancelLabel={t("common.cancel")}
        variant="destructive"
        confirming={deleting}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) {
            setDeleteConfirmOpen(false);
          }
        }}
      />
    </AppShell>
  );
}
