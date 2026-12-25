import type { ActivityEntryResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import { t } from "@i18n";
import { type ActivityList, appendActivityPage, compareActivityEntries } from "@tend/domain";
import type { ActivityListParams } from "@utils/activitySearch";
import { formatDateInSentence } from "@utils/dates";
import { getErrorMessage } from "@utils/networkError";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type LoadedActivity = ActivityList<ActivityEntryResponse, ActivityListParams>;

interface LoadMoreAttempt {
  from: Pick<LoadedActivity, "filters" | "nextCursor">;
  status: "loading" | "failed";
}

/** `filters` must be memoized: a new object starts the list over from the newest events. */
export function useActivityEvents(api: TendApi, filters: ActivityListParams, enabled = true) {
  const [list, setList] = useState<LoadedActivity>({ entries: [], nextCursor: null, filters });
  const [loadMoreAttempt, setLoadMoreAttempt] = useState<LoadMoreAttempt | null>(null);
  const listRef = useRef(list);
  listRef.current = list;
  const latestLoad = useRef(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadActivity = useCallback(async () => {
    latestLoad.current += 1;
    const load = latestLoad.current;
    setLoading(true);
    setError(null);
    try {
      const body = await api.listActivity(filters);
      if (load === latestLoad.current) {
        setList({ entries: body.events, nextCursor: body.nextCursor ?? null, filters });
      }
    } catch (loadError) {
      if (load === latestLoad.current) {
        setError(getErrorMessage(loadError, t("errors.activity.load")));
      }
    } finally {
      if (load === latestLoad.current) {
        setLoading(false);
      }
    }
  }, [api, filters]);

  const loadMoreStatus =
    loadMoreAttempt?.from.filters === list.filters &&
    loadMoreAttempt.from.nextCursor === list.nextCursor
      ? loadMoreAttempt.status
      : "idle";

  /** Resolves to how many older events arrived, or null when nothing was added. */
  const loadMore = useCallback(async (): Promise<number | null> => {
    const requested = listRef.current;
    if (!requested.nextCursor) {
      return null;
    }

    setLoadMoreAttempt({ from: requested, status: "loading" });
    try {
      const body = await api.listActivity({ ...requested.filters, cursor: requested.nextCursor });
      if (listRef.current.filters !== requested.filters) {
        return null;
      }
      setList((current) =>
        appendActivityPage(current, requested, {
          entries: body.events,
          nextCursor: body.nextCursor ?? null,
        }),
      );
      return body.events.length;
    } catch {
      setLoadMoreAttempt({ from: requested, status: "failed" });
      return null;
    }
  }, [api]);

  useEffect(() => {
    if (!enabled) {
      latestLoad.current += 1;
      setLoading(false);
      setError(null);
      setList({ entries: [], nextCursor: null, filters });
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
  }, [enabled, filters, loadActivity]);

  const deleteActivity = useCallback(
    async (eventId: string) => {
      await api.deleteActivity(eventId);
      setList((current) => ({
        ...current,
        entries: current.entries.filter((event) => event.id !== eventId),
      }));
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
      setList((current) => ({
        ...current,
        entries: replaceActivityEvent(current.entries, updatedEvent),
      }));
    },
    [api],
  );

  const visibleEvents = enabled ? list.entries : [];
  const groups = useMemo(() => groupEventsByWeek(visibleEvents), [visibleEvents]);

  return {
    deleteActivity,
    error,
    events: visibleEvents,
    groups,
    hasMore: enabled && list.nextCursor !== null,
    loadActivity,
    loadMore,
    loadMoreStatus,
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
    .sort(compareActivityEntries);
}

function groupEventsByWeek(events: ActivityEntryResponse[]) {
  const groups = new Map<string, ActivityEntryResponse[]>();

  for (const event of events) {
    const date = new Date(event.tendedAt);
    const start = new Date(date);
    start.setDate(date.getDate() - date.getDay());
    const label = weekLabel(start);
    groups.set(label, [...(groups.get(label) ?? []), event]);
  }

  return Array.from(groups.entries()).map(([label, groupEvents]) => ({
    label,
    events: groupEvents,
  }));
}

function weekLabel(start: Date) {
  const today = new Date();
  const currentWeekStart = new Date(today);
  currentWeekStart.setDate(today.getDate() - today.getDay());

  if (start.toDateString() === currentWeekStart.toDateString()) {
    return t("activity.group.thisWeek");
  }

  const previousWeekStart = new Date(currentWeekStart);
  previousWeekStart.setDate(currentWeekStart.getDate() - 7);

  if (start.toDateString() === previousWeekStart.toDateString()) {
    return t("activity.group.lastWeek");
  }

  return t("activity.group.weekOf", { date: formatDateInSentence(start.toISOString()) });
}
