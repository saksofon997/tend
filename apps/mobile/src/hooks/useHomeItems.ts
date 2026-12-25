import { REMINDER_POLL_MS } from "@/constants";
import type { ItemResponse, ReminderResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import type { HomeMemory } from "@hooks/useHomeMemory";
import { t } from "@i18n";
import {
  HOME_DAY_CHECK_MS,
  type LifeArea,
  compareForHome,
  createHomeSchedule,
  createHomeSync,
} from "@tend/domain";
import { pickHighlight } from "@utils/highlight";
import { retainLifeAreaFilter } from "@utils/homeGroups";
import { getErrorMessage } from "@utils/networkError";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";

export function useHomeItems(api: TendApi, memory: HomeMemory) {
  const [items, setItems] = useState<ItemResponse[]>(memory.items ?? []);
  const [surfaceNow, setSurfaceNow] = useState(memory.surfaceNow);
  const [loaded, setLoaded] = useState(Boolean(memory.items?.length));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lifeAreaFilter, setLifeAreaFilter] = useState(memory.lifeAreaFilter);
  const timeZone = useRef<string | undefined>(undefined);

  useEffect(() => {
    memory.lifeAreaFilter = lifeAreaFilter;
  }, [lifeAreaFilter, memory]);

  const sync = useMemo(
    () =>
      createHomeSync({
        load: () =>
          Promise.all([
            api.listItems(),
            // Home still has the item list if these are temporarily unavailable.
            api
              .listReminders()
              .catch(() => null),
            api.getSettings().catch(() => null),
          ]),
        apply: ([itemsBody, reminders, settingsBody]) => {
          memory.items = itemsBody.items;
          setItems(itemsBody.items);
          if (reminders) {
            memory.surfaceNow = reminders.surfaceNow;
            setSurfaceNow(reminders.surfaceNow);
          }
          timeZone.current = settingsBody?.settings.timezone ?? timeZone.current;
          setLifeAreaFilter((selected) => retainLifeAreaFilter(selected, itemsBody.items));
          setError(null);
          setLoaded(true);
        },
        fail: (loadError) => {
          setError(getErrorMessage(loadError, t("errors.item.load")));
        },
      }),
    [api, memory],
  );

  const loadItems = useCallback(
    async (showRefreshing = false) => {
      if (showRefreshing) {
        setRefreshing(true);
      }

      setError(null);
      await sync.revalidate();
      setRefreshing(false);
    },
    [sync],
  );

  useEffect(() => {
    void sync.revalidate();

    const isDue = createHomeSchedule(REMINDER_POLL_MS);
    const interval = setInterval(() => {
      if (isDue(timeZone.current)) {
        void sync.revalidate();
      }
    }, HOME_DAY_CHECK_MS);
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void sync.revalidate();
      }
    });

    return () => {
      clearInterval(interval);
      appState.remove();
    };
  }, [sync]);

  const markTended = useCallback(
    (itemId: string) =>
      sync.mutate(async () => {
        const body = await api.tendItem(itemId);
        const replace = (item: ItemResponse) => (item.id === itemId ? body.item : item);
        memory.items = memory.items?.map(replace) ?? null;
        setItems((current) => current.map(replace));
        return body;
      }),
    [api, memory, sync],
  );

  const undoTend = useCallback(
    (eventId: string) => sync.mutate(() => api.deleteActivity(eventId)),
    [api, sync],
  );

  const filteredItems = useMemo(() => {
    if (!lifeAreaFilter) {
      return items;
    }

    return items.filter((item) => item.lifeArea === lifeAreaFilter);
  }, [items, lifeAreaFilter]);

  const highlight = useMemo(
    () => pickHighlight(surfaceNow, filteredItems),
    [surfaceNow, filteredItems],
  );

  const groups = useMemo(() => groupItemsByAttention(filteredItems), [filteredItems]);

  return {
    error,
    filteredItems,
    groups,
    highlight,
    items,
    lifeAreaFilter,
    loadItems,
    loaded,
    markTended,
    refreshing,
    setLifeAreaFilter,
    undoTend,
  };
}

function groupItemsByAttention(items: ItemResponse[]) {
  const sorted = [...items].sort(compareForHome);

  return {
    needsAttention: sorted.filter((item) => item.status === "needs_attention"),
    gettingStale: sorted.filter((item) => item.status === "getting_stale"),
    lookingGood: sorted.filter((item) => item.status === "fresh"),
  };
}
