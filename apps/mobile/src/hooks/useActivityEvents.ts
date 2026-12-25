import type { ActivityEntryResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import { t } from "@i18n";
import { calendarDateString, calendarWeekStart, shiftCalendarDate } from "@tend/domain";
import type { ActivityListParams } from "@utils/activitySearch";
import { formatDateInSentence } from "@utils/dates";
import { getErrorMessage } from "@utils/networkError";
import { deviceTimeZone } from "@utils/timezone";
import { useCallback, useEffect, useMemo, useState } from "react";

export function useActivityEvents(api: TendApi, filters: ActivityListParams = {}, enabled = true) {
  const [events, setEvents] = useState<ActivityEntryResponse[]>([]);
  const [timeZone, setTimeZone] = useState(deviceTimeZone);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadActivity = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const body = await api.listActivity(filters);
      setEvents(body.events);
      setTimeZone(body.timezone ?? deviceTimeZone());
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
    async (eventId: string, tendedAt: string) => {
      const body = await api.updateActivity(eventId, tendedAt);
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
    timeZone,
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
  const currentWeekStart = calendarWeekStart(calendarDateString(now, timeZone));
  const groups = new Map<string, ActivityEntryResponse[]>();

  for (const event of events) {
    const weekStart = calendarWeekStart(calendarDateString(new Date(event.tendedAt), timeZone));
    groups.set(weekStart, [...(groups.get(weekStart) ?? []), event]);
  }

  return Array.from(groups.entries()).map(([weekStart, groupEvents]) => ({
    label: weekLabel(weekStart, currentWeekStart),
    events: groupEvents,
  }));
}

function weekLabel(weekStart: string, currentWeekStart: string) {
  if (weekStart === currentWeekStart) {
    return t("activity.group.thisWeek");
  }

  if (weekStart === shiftCalendarDate(currentWeekStart, -7)) {
    return t("activity.group.lastWeek");
  }

  return t("activity.group.weekOf", { date: formatDateInSentence(weekStart) });
}
