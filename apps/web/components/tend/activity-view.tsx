"use client";

import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { ActivityFilters } from "@/components/tend/activity-filters";
import { ActivityListItem, activityListItemId } from "@/components/tend/activity-list-item";
import { EmptyStatePreset } from "@/components/tend/empty-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ActivityPageResponse } from "@/lib/activity/load";
import { activityLoadErrorMessage, isAbortError } from "@/lib/activity/load-error";
import {
  type ActivitySearchFilters,
  EMPTY_ACTIVITY_SEARCH_FILTERS,
  activitySearchQueryString,
  canRequestActivitySearch,
  hasActivitySearchFilters,
} from "@/lib/activity/search-filters";
import type { ActivityEntryResponse } from "@/lib/activity/serialize";
import { groupActivityEntriesByWeek } from "@/lib/activity/week-groups";
import { useI18n } from "@/lib/i18n/client";
import { type ActivityList, appendActivityPage, compareActivityEntries } from "@tend/domain";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

type LoadedActivity = ActivityList<ActivityEntryResponse, ActivitySearchFilters>;

interface LoadMoreAttempt {
  from: Pick<LoadedActivity, "filters" | "nextCursor">;
  status: "loading" | "failed";
}

function toLoadedActivity(
  page: ActivityPageResponse,
  filters: ActivitySearchFilters,
): LoadedActivity {
  return { entries: page.events, nextCursor: page.nextCursor, filters };
}

interface ActivityViewProps {
  user: { displayName: string };
  initialPage: ActivityPageResponse;
}

export function ActivityView({ user, initialPage }: ActivityViewProps) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const [filters, setFilters] = useState<ActivitySearchFilters>(EMPTY_ACTIVITY_SEARCH_FILTERS);
  const [list, setList] = useState(() =>
    toLoadedActivity(initialPage, EMPTY_ACTIVITY_SEARCH_FILTERS),
  );
  const [loadMoreAttempt, setLoadMoreAttempt] = useState<LoadMoreAttempt | null>(null);
  const [loadedMoreMessage, setLoadedMoreMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const skipInitialFetch = useRef(true);
  const loadMoreButton = useRef<HTMLButtonElement>(null);
  // Refs, so a router refresh after an edit does not reload the list and drop the older pages.
  const initialPageRef = useRef(initialPage);
  initialPageRef.current = initialPage;
  const listRef = useRef(list);
  listRef.current = list;
  const weekGroups = groupActivityEntriesByWeek(list.entries, new Date(), locale);
  const filtersActive = hasActivitySearchFilters(filters);
  const loadMoreStatus =
    loadMoreAttempt?.from.filters === list.filters &&
    loadMoreAttempt.from.nextCursor === list.nextCursor
      ? loadMoreAttempt.status
      : "idle";

  useEffect(() => {
    if (skipInitialFetch.current && !hasActivitySearchFilters(filters)) {
      skipInitialFetch.current = false;
      return;
    }

    setLoadedMoreMessage("");

    if (!canRequestActivitySearch(filters)) {
      return;
    }

    if (!hasActivitySearchFilters(filters)) {
      setList(toLoadedActivity(initialPageRef.current, filters));
      setError(null);
    }

    const controller = new AbortController();
    const delay = filters.q.trim() ? 250 : 0;
    const fallback = t("errors.activity.load");
    const handle = window.setTimeout(async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/v1/activity${activitySearchQueryString(filters)}`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(fallback);
        }

        setList(toLoadedActivity((await response.json()) as ActivityPageResponse, filters));
      } catch (loadError) {
        if (isAbortError(loadError)) {
          return;
        }

        setError(activityLoadErrorMessage(loadError, fallback));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, delay);

    return () => {
      window.clearTimeout(handle);
      controller.abort();
    };
  }, [filters, t]);

  async function handleLoadMore() {
    const requested = list;
    if (!requested.nextCursor || loading || loadMoreStatus === "loading") {
      return;
    }

    setLoadMoreAttempt({ from: requested, status: "loading" });
    setLoadedMoreMessage("");

    try {
      const query = activitySearchQueryString(requested.filters, { cursor: requested.nextCursor });
      const response = await fetch(`/api/v1/activity${query}`);
      if (!response.ok) {
        throw new Error("Load more failed");
      }

      const page = (await response.json()) as ActivityPageResponse;
      if (listRef.current.filters !== requested.filters) {
        return;
      }

      const loadedIds = new Set(listRef.current.entries.map((entry) => entry.id));
      const firstOlderEntry = page.events.find((entry) => !loadedIds.has(entry.id));
      const buttonHadFocus = document.activeElement === loadMoreButton.current;

      flushSync(() => {
        setList((current) =>
          appendActivityPage(current, requested, {
            entries: page.events,
            nextCursor: page.nextCursor,
          }),
        );
        setLoadedMoreMessage(t("activity.loadedMore", { count: page.events.length }));
      });

      if (firstOlderEntry && buttonHadFocus) {
        document.getElementById(activityListItemId(firstOlderEntry.id))?.focus();
      }
    } catch {
      setLoadMoreAttempt({ from: requested, status: "failed" });
    }
  }

  async function handleEventUpdate(eventId: string, tendedAt: string) {
    setError(null);

    const response = await fetch(`/api/v1/activity/${eventId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tendedAt }),
    });

    if (!response.ok) {
      throw new Error("Update failed");
    }

    const body = (await response.json()) as { event: { id: string; tendedAt: string } };
    setList((current) => ({
      ...current,
      entries: current.entries
        .map((entry) =>
          entry.id === eventId ? { ...entry, tendedAt: body.event.tendedAt } : entry,
        )
        .sort(compareActivityEntries),
    }));
    // The corrected date may fall outside the range, so ask again from the first page.
    setFilters((current) => (current.from || current.to ? { ...current } : current));
    router.refresh();
  }

  async function handleEventDelete(eventId: string) {
    setError(null);

    const response = await fetch(`/api/v1/activity/${eventId}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      throw new Error("Delete failed");
    }

    setList((current) => ({
      ...current,
      entries: current.entries.filter((entry) => entry.id !== eventId),
    }));
    router.refresh();
  }

  return (
    <AppShell user={user} activePath="/history">
      <PageHeader title={t("activity.title")} subtitle={t("activity.subtitle")} />

      <ActivityFilters value={filters} onChange={setFilters} />

      {error ? (
        <Alert variant="error" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {list.entries.length === 0 && !list.nextCursor ? (
        <EmptyStatePreset preset={filtersActive ? "no-activity-matches" : "no-activity"} />
      ) : (
        <div className={loading ? "pointer-events-none opacity-70" : undefined} aria-busy={loading}>
          <div className="flex flex-col gap-6">
            {weekGroups.map((group) => (
              <section key={group.key} aria-labelledby={`activity-week-${group.key}`}>
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <h2
                    id={`activity-week-${group.key}`}
                    className="font-medium text-foreground text-sm"
                  >
                    {group.label}
                  </h2>
                  <span className="text-muted-foreground text-xs">
                    {group.entries.length === 1
                      ? t("activity.eventCountOne")
                      : t("activity.eventCount", { count: group.entries.length })}
                  </span>
                </div>

                <ul className="group flex flex-col gap-3">
                  {group.entries.map((entry) => (
                    <ActivityListItem
                      key={entry.id}
                      entry={entry}
                      onUpdate={handleEventUpdate}
                      onDelete={handleEventDelete}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {list.nextCursor ? (
            <div className="mt-6 flex flex-col items-center gap-3">
              {loadMoreStatus === "failed" ? (
                <Alert variant="error">
                  <AlertDescription>{t("errors.activity.loadMore")}</AlertDescription>
                </Alert>
              ) : null}
              {/* aria-disabled keeps keyboard focus on the button while the page loads. */}
              <Button
                ref={loadMoreButton}
                type="button"
                variant="secondary"
                size="lg"
                className="aria-disabled:opacity-50"
                onClick={handleLoadMore}
                aria-disabled={loading || loadMoreStatus === "loading"}
              >
                {loadMoreStatus === "loading" ? (
                  <Loader2
                    className="h-4 w-4 animate-spin motion-reduce:animate-none"
                    aria-hidden
                  />
                ) : null}
                {t(loadMoreStatus === "loading" ? "activity.loadingMore" : "activity.loadMore")}
              </Button>
            </div>
          ) : null}
        </div>
      )}

      <output className="sr-only">{loadedMoreMessage}</output>
    </AppShell>
  );
}
