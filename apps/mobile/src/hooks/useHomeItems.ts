import type { ItemResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import { t } from "@i18n";
import { type LifeArea, compareForHome } from "@tend/domain";
import { retainLifeAreaFilter } from "@utils/homeGroups";
import { createItemListSync } from "@utils/itemListSync";
import { getErrorMessage } from "@utils/networkError";
import { useCallback, useEffect, useMemo, useState } from "react";

export function useHomeItems(api: TendApi) {
  const [items, setItems] = useState<ItemResponse[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lifeAreaFilter, setLifeAreaFilter] = useState<LifeArea | null>(null);

  const sync = useMemo(() => createItemListSync(() => api.listItems()), [api]);

  const loadItems = useCallback(
    async (showRefreshing = false) => {
      if (showRefreshing) {
        setRefreshing(true);
      }

      setError(null);
      try {
        const body = await sync.load();
        if (!body) {
          return;
        }
        setItems(body.items);
        setLoaded(true);
        setLifeAreaFilter((selected) => retainLifeAreaFilter(selected, body.items));
      } catch (loadError) {
        setError(getErrorMessage(loadError, t("errors.item.load")));
      }
      setRefreshing(false);
    },
    [sync],
  );

  useEffect(() => {
    let mounted = true;

    async function loadInitialItems() {
      await loadItems();
      if (!mounted) {
        return;
      }
    }

    loadInitialItems();
    return () => {
      mounted = false;
    };
  }, [loadItems]);

  const markTended = useCallback(
    async (itemId: string) => {
      const body = await sync.write(() => api.tendItem(itemId));
      setItems((current) => current.map((item) => (item.id === itemId ? body.item : item)));
      return body;
    },
    [api, sync],
  );

  const undoTend = useCallback(
    async (eventId: string) => {
      await sync.write(() => api.deleteActivity(eventId));
    },
    [api, sync],
  );

  const filteredItems = useMemo(() => {
    if (!lifeAreaFilter) {
      return items;
    }

    return items.filter((item) => item.lifeArea === lifeAreaFilter);
  }, [items, lifeAreaFilter]);

  const groups = useMemo(() => groupItemsByAttention(filteredItems), [filteredItems]);

  return {
    error,
    filteredItems,
    groups,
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
