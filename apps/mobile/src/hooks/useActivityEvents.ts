import type { ActivityEntryResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import { t } from "@i18n";
import { calendarDateString, calendarWeekStart, shiftCalendarDate } from "@tend/domain";
import type { ActivityListParams } from "@utils/activitySearch";
import { formatDateInSentence } from "@utils/dates";
import { getErrorMessage } from "@utils/networkError";
import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

export function createActivityLoader({
  setError,
  setEvents,
  onLoaded,
}: {
  setError: (error: string | null) => void;
  setEvents: Dispatch<SetStateAction<ActivityEntryResponse[]>>;
  onLoaded?: (filters: ActivityListParams) => void;
}) {
  let latestRequest = 0;
  let reload = async () => {};

  async function fetchLatest(api: Pick<TendApi, "listActivity">, filters: ActivityListParams) {
    latestRequest += 1;
    const request = latestRequest;
    setError(null);
    try {
      const body = await api.listActivity(filters);
      if (request === latestRequest) {
        setEvents(body.events);
        onLoaded?.(filters);
      }
    } catch (loadError) {
      if (request === latestRequest) {
        setError(getErrorMessage(loadError, t("errors.activity.load")));
      }
    }
  }

  return {
    cancel() {
      latestRequest += 1;
      reload = async () => {};
    },
    load(api: Pick<TendApi, "listActivity">, filters: ActivityListParams) {
      reload = () => fetchLatest(api, filters);
      return reload();
    },
    async deleteEvent(api: Pick<TendApi, "deleteActivity">, eventId: string) {
      await api.deleteActivity(eventId);
      setEvents((current) => current.filter((event) => event.id !== eventId));
      await reload();
    },
    async updateEvent(api: Pick<TendApi, "updateActivity">, eventId: string, tendedOn: string) {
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
      await reload();
    },
  };
}

export function useActivityEvents(
  api: TendApi,
  filters: ActivityListParams,
  enabled: boolean,
  timeZone: string,
) {
  const [events, setEvents] = useState<ActivityEntryResponse[]>([]);
  const [loadedFilters, setLoadedFilters] = useState<ActivityListParams | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [loader] = useState(() =>
    createActivityLoader({ setError, setEvents, onLoaded: setLoadedFilters }),
  );

  const loadActivity = useCallback(() => loader.load(api, filters), [loader, api, filters]);

  useEffect(() => {
    if (!enabled) {
      setLoadedFilters(null);
      setError(null);
      setEvents((current) => (current.length > 0 ? [] : current));
      return;
    }

    loadActivity();
    return loader.cancel;
  }, [enabled, loader, loadActivity]);

  const deleteActivity = useCallback(
    (eventId: string) => loader.deleteEvent(api, eventId),
    [loader, api],
  );

  const updateActivity = useCallback(
    (eventId: string, tendedOn: string) => loader.updateEvent(api, eventId, tendedOn),
    [loader, api],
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
    loaded: loadedFilters === filters,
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
