"use client";

import { ItemForm, type ItemFormValues } from "@/components/forms/item-form";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { ItemTendCalendar } from "@/components/tend/item-tend-calendar";
import { LifeAreaTile } from "@/components/tend/life-area-tile";
import { MarkTendedButton } from "@/components/tend/mark-tended-button";
import { RelativeTime } from "@/components/tend/relative-time";
import { SharedWithBadge } from "@/components/tend/shared-with-badge";
import { StatusBadge } from "@/components/tend/status-badge";
import { TendEventRow } from "@/components/tend/tend-event-row";
import { TypeBadge } from "@/components/tend/type-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { StatRow } from "@/components/ui/stat-row";
import { formatDateInSentence, formatRhythm } from "@/lib/design/relative-time";
import { useI18n } from "@/lib/i18n/client";
import { LIFE_AREA_TRANSLATION_KEYS } from "@/lib/i18n/labels";
import { type DetailTendAction, runDetailTendAction } from "@/lib/items/detail-tend-action";
import type {
  ItemRegularityResponse,
  ItemResponse,
  TendEventResponse,
} from "@/lib/items/serialize";
import { dateInputToIso } from "@/lib/onboarding/constants";
import { cn } from "@/lib/utils";
import {
  calendarDateParts,
  calendarDateString,
  serbianDayForms,
  zonedCalendarDayNoon,
} from "@tend/domain";
import { CalendarPlus, Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

const RECENT_EVENTS_SHOWN = 5;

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
  const [selectedDate, setSelectedDate] = useState(today);

  const [dayPending, setDayPending] = useState(false);
  const [needsTendRefresh, setNeedsTendRefresh] = useState(false);
  const [removeDayOpen, setRemoveDayOpen] = useState(false);
  const [showAllEvents, setShowAllEvents] = useState(false);

  const isMustAttention = item.type === "must" && item.status === "needs_attention";
  const raisedClassName = isMustAttention ? "bg-[var(--tend-bg-raised)]" : undefined;
  const tendedDates = useMemo(() => new Set(regularity.tendedDates), [regularity.tendedDates]);

  async function refreshDetail() {
    const detailResponse = await fetch(`/api/v1/items/${item.id}`);
    if (!detailResponse.ok) {
      return false;
    }

    const detail = (await detailResponse.json()) as {
      item: ItemResponse;
      recentEvents: TendEventResponse[];
      regularity: ItemRegularityResponse;
    };
    setItem(detail.item);
    setEvents(detail.recentEvents);
    setRegularity(detail.regularity);
    return true;
  }

  async function refreshDetailAndRouter() {
    if (!(await refreshDetail())) {
      setError(t("errors.item.update"));
    }
    router.refresh();
  }

  async function handleTendAction(action: DetailTendAction) {
    setError(null);
    const result = await runDetailTendAction({
      action,
      itemId: item.id,
      refreshDetail,
      setPending: setDayPending,
    });

    if (result === "writeFailed") {
      setError(t("errors.item.markDetail"));
      return false;
    }

    setNeedsTendRefresh(result === "refreshFailed");
    if (result === "refreshed") {
      router.refresh();
    }
    return true;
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
    await refreshDetailAndRouter();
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

    await refreshDetailAndRouter();
  }

  async function handleEventDelete(eventId: string) {
    const response = await fetch(`/api/v1/activity/${eventId}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      throw new Error(t("errors.activity.delete"));
    }

    await refreshDetailAndRouter();
  }

  const eventsOnSelectedDay = events.filter(
    (event) => calendarDateString(new Date(event.tendedAt), timeZone) === selectedDate,
  );
  const selectedDayTended = tendedDates.has(selectedDate);

  async function handleAddSelectedDay() {
    await handleTendAction({
      type: "save",
      tendedAt:
        selectedDate === today
          ? undefined
          : zonedCalendarDayNoon(selectedDate, timeZone).toISOString(),
    });
  }

  async function handleRemoveSelectedDay() {
    setDayPending(true);
    setError(null);
    try {
      for (const event of eventsOnSelectedDay) {
        await handleEventDelete(event.id);
      }
    } catch {
      setError(t("errors.activity.delete"));
    } finally {
      setDayPending(false);
      setRemoveDayOpen(false);
    }
  }

  const days = (count: number) => t(count === 1 ? "unit.day" : "unit.days", serbianDayForms(count));
  const stats = [
    {
      label: t("items.detail.stats.thisMonth"),
      value: String(regularity.tendedDaysThisMonth),
      unit: days(regularity.tendedDaysThisMonth),
    },
    regularity.typicalGapDays === null
      ? { label: t("items.detail.stats.usualGap"), value: "–" }
      : {
          label: t("items.detail.stats.usualGap"),
          value: String(regularity.typicalGapDays),
          unit: days(regularity.typicalGapDays),
        },
    {
      label: t("items.detail.stats.total"),
      value: String(regularity.tendedDayCount),
      unit: days(regularity.tendedDayCount),
    },
  ];
  const visibleEvents = showAllEvents ? events : events.slice(0, RECENT_EVENTS_SHOWN);
  const sentenceDate = formatDateInSentence(selectedDate, locale);

  if (editing) {
    return (
      <AppShell user={user} activePath="/">
        <PageHeader title={t("items.edit.title")} />
        {error ? (
          <Alert variant="error" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <Card className="p-4 sm:p-6">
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
            <div className="mt-6 border-t border-[var(--tend-border-subtle)] pt-5">
              <p className="mb-3 text-sm text-muted-foreground">{t("items.delete.description")}</p>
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
        </Card>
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

  return (
    <AppShell user={user} activePath="/" width="wide">
      <PageHeader title={item.name} back={{ href: "/", label: t("nav.home") }} />

      {error ? (
        <Alert variant="error" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {needsTendRefresh ? (
        <div className="mb-6 space-y-2">
          <Alert variant="info">
            <AlertDescription>{t("items.detail.calendar.refreshFailed")}</AlertDescription>
          </Alert>
          <Button
            type="button"
            variant="secondary"
            className="min-h-11"
            disabled={dayPending}
            onClick={() => void handleTendAction({ type: "refresh" })}
          >
            {t(dayPending ? "items.markTendedUpdating" : "items.detail.calendar.retryRefresh")}
          </Button>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr]">
        <Card
          className={cn(
            "flex flex-col gap-4 p-4 sm:p-5 lg:col-start-2",
            isMustAttention && "bg-[var(--tend-type-must-bg)]",
          )}
        >
          <div className="flex items-start gap-3">
            <LifeAreaTile area={item.lifeArea} status={item.status} className={raisedClassName} />
            <div className="min-w-0 flex-1">
              <RelativeTime
                daysSince={item.daysSinceLastTended}
                className="font-medium text-foreground"
              />
              <p className="mt-0.5 text-sm text-muted-foreground">
                {formatRhythm(item.rhythmDays, locale)}
                {item.lifeArea ? ` · ${t(LIFE_AREA_TRANSLATION_KEYS[item.lifeArea])}` : null}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <StatusBadge status={item.status} className={raisedClassName} />
                <TypeBadge type={item.type} className={raisedClassName} />
                {item.sharedWith ? (
                  <SharedWithBadge displayName={item.sharedWith.displayName} />
                ) : null}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <MarkTendedButton
              itemId={item.id}
              onTend={() => handleTendAction({ type: "save" })}
              disabled={dayPending || needsTendRefresh}
              className="min-h-11 grow-[3]"
            />
            <Button
              type="button"
              variant="secondary"
              className="min-h-11 grow"
              onClick={() => setEditing(true)}
              aria-label={t("items.detail.editAction")}
            >
              <Pencil className="size-4" strokeWidth={1.5} aria-hidden />
              {t("common.edit")}
            </Button>
          </div>
        </Card>

        <section
          aria-labelledby="item-calendar-heading"
          className="lg:col-start-1 lg:row-span-2 lg:row-start-1"
        >
          <Card className="flex flex-col gap-5 p-4 sm:p-6">
            <h2 id="item-calendar-heading" className="sr-only">
              {t("items.detail.calendar.title")}
            </h2>
            <StatRow stats={stats} />
            <div className="border-t border-[var(--tend-border-subtle)] pt-4">
              <ItemTendCalendar
                year={visibleMonth.year}
                month={visibleMonth.month}
                selectedDate={selectedDate}
                today={today}
                tendedDates={tendedDates}
                onSelect={setSelectedDate}
                onMonthChange={setVisibleMonth}
              />
            </div>
            <div className="flex min-h-11 items-center justify-between gap-3 border-t border-[var(--tend-border-subtle)] pt-4">
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {selectedDate > today
                  ? t("items.detail.calendar.selectedFuture", { date: sentenceDate })
                  : t(
                      selectedDayTended
                        ? "items.detail.calendar.selectedTended"
                        : "items.detail.calendar.selectedEmpty",
                      { date: sentenceDate },
                    )}
              </p>
              {!selectedDayTended && selectedDate <= today ? (
                <Button
                  type="button"
                  variant="secondary"
                  className="min-h-11 shrink-0"
                  disabled={dayPending || needsTendRefresh}
                  onClick={() => void handleAddSelectedDay()}
                >
                  <CalendarPlus className="size-4" strokeWidth={1.5} aria-hidden />
                  {t("items.detail.calendar.addDay")}
                </Button>
              ) : eventsOnSelectedDay.length > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11 shrink-0"
                  disabled={dayPending || needsTendRefresh}
                  onClick={() => setRemoveDayOpen(true)}
                >
                  <Trash2 className="size-4" strokeWidth={1.5} aria-hidden />
                  {t("items.detail.calendar.removeDay")}
                </Button>
              ) : null}
            </div>
          </Card>
        </section>

        <section aria-labelledby="recent-events-heading" className="lg:col-start-2">
          <h2
            id="recent-events-heading"
            className="mb-2 font-display text-xl font-medium text-foreground"
          >
            {t("items.detail.recentEvents.title")}
          </h2>
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("items.detail.noEvents")}</p>
          ) : (
            <Card className="overflow-hidden">
              <ul className="divide-y divide-[var(--tend-border-subtle)]">
                {visibleEvents.map((event) => (
                  <TendEventRow
                    key={event.id}
                    event={event}
                    onUpdate={handleEventUpdate}
                    onDelete={handleEventDelete}
                  />
                ))}
              </ul>
              {events.length > RECENT_EVENTS_SHOWN ? (
                <button
                  type="button"
                  aria-expanded={showAllEvents}
                  onClick={() => setShowAllEvents((current) => !current)}
                  className="min-h-11 w-full border-t border-[var(--tend-border-subtle)] text-sm font-medium text-primary hover:bg-[var(--tend-bg-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  {t(showAllEvents ? "common.showLess" : "common.showMore")}
                </button>
              ) : null}
            </Card>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={removeDayOpen}
        title={t("activity.event.confirmRemove.title")}
        description={t("activity.event.confirmRemove.message")}
        confirmLabel={t("items.detail.calendar.removeDay")}
        cancelLabel={t("common.cancel")}
        variant="destructive"
        confirming={dayPending}
        onConfirm={() => void handleRemoveSelectedDay()}
        onCancel={() => setRemoveDayOpen(false)}
      />
    </AppShell>
  );
}
