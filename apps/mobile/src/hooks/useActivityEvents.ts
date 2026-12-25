import type { ActivityEntryResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import { t } from "@i18n";
import { calendarDateString, calendarWeekStart, shiftCalendarDate } from "@tend/domain";
import type { ActivityListParams } from "@utils/activitySearch";
import { formatDateInSentence } from "@utils/dates";
import { getErrorMessage } from "@utils/networkError";
import { useCallback, useEffect, useMemo, useState } from "react";

export function useActivityEvents(
  api: TendApi,
  filters: ActivityListParams,
  enabled: boolean,
  timeZone: string,
) {
  const [events, setEvents] = useState<ActivityEntryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadActivity = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const body = await api.listActivity(filters);
      setEvents(body.events);
    } catch (loadError) {
      setError(getErrorMessage(loadError, t("errors.activity.load")));
    } finally {
      setLoading(false);
    }
  }, [api, filters]);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      setError(null);
      setEvents((current) => (current.length > 0 ? [] : current));
      return;
    }

    let mounted = true;

    async function loadInitialActivity() {
      await loadActivity();
      if (!mounted) {
        return;
      }
    }

    loadInitialActivity();
    return () => {
      mounted = false;
    };
  }, [enabled, loadActivity]);

  const deleteActivity = useCallback(
    async (eventId: string) => {
      await api.deleteActivity(eventId);
      setEvents((current) => current.filter((event) => event.id !== eventId));
    },
    [api],
  );

  const updateActivity = useCallback(
    async (eventId: string, tendedOn: string) => {
      const body = await api.updateActivity(eventId, tendedOn);
      const updatedEvent: ActivityEntryResponse = {
        id: body.event.id,
        itemId: body.event.itemId,
        itemName: body.item.name,
        itemType: body.item.type,
        tendedAt: body.event.tendedAt,
        createdAt: body.event.createdAt,
      };
      setEvents((current) => replaceActivityEvent(current, updatedEvent));
    },
    [api],
  );

  const visibleEvents = enabled ? events : [];
  const groups = useMemo(
    () => groupEventsByWeek(visibleEvents, timeZone),
    [visibleEvents, timeZone],
  );

  return {
    deleteActivity,
    error,
    events: visibleEvents,
    groups,
    loadActivity,
    loading,
    updateActivity,
  };
}

export function replaceActivityEvent(
  events: ActivityEntryResponse[],
  updatedEvent: ActivityEntryResponse,
) {
  return events
    .map((event) => (event.id === updatedEvent.id ? updatedEvent : event))
    .sort((a, b) => new Date(b.tendedAt).getTime() - new Date(a.tendedAt).getTime());
}

export function groupEventsByWeek(
  events: ActivityEntryResponse[],
  timeZone: string,
  now = new Date(),
) {
  const today = calendarDateString(now, timeZone);
  const groups = new Map<string, ActivityEntryResponse[]>();

  for (const event of events) {
    const start = calendarWeekStart(calendarDateString(new Date(event.tendedAt), timeZone));
    const label = weekLabel(start, today);
    groups.set(label, [...(groups.get(label) ?? []), event]);
  }

  return Array.from(groups.entries()).map(([label, groupEvents]) => ({
    label,
    events: groupEvents,
  }));
}

function weekLabel(start: string, today: string) {
  const currentWeekStart = calendarWeekStart(today);

  if (start === currentWeekStart) {
    return t("activity.group.thisWeek");
  }

  if (start === shiftCalendarDate(currentWeekStart, -7)) {
    return t("activity.group.lastWeek");
  }

  return t("activity.group.weekOf", { date: formatDateInSentence(start) });
}
