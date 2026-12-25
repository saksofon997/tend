import type { ItemResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import type { HomeMemory } from "@hooks/useHomeMemory";
import { t } from "@i18n";
import { type LifeArea, compareForHome } from "@tend/domain";
import { retainLifeAreaFilter } from "@utils/homeGroups";
import { getErrorMessage } from "@utils/networkError";
import { useCallback, useEffect, useMemo, useState } from "react";

export function useHomeItems(api: TendApi, memory: HomeMemory) {
  const [items, setItems] = useState<ItemResponse[]>(memory.items ?? []);
  const [loading, setLoading] = useState(!memory.items?.length);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lifeAreaFilter, setLifeAreaFilter] = useState(memory.lifeAreaFilter);

  useEffect(() => {
    memory.lifeAreaFilter = lifeAreaFilter;
  }, [lifeAreaFilter, memory]);

  const loadItems = useCallback(
    async (showRefreshing = false) => {
      if (showRefreshing) {
        setRefreshing(true);
      }

      setError(null);
      try {
        const body = await api.listItems();
        memory.items = body.items;
        setItems(body.items);
        setLifeAreaFilter((selected) => retainLifeAreaFilter(selected, body.items));
      } catch (loadError) {
        setError(getErrorMessage(loadError, t("errors.item.load")));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [api, memory],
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
      const body = await api.tendItem(itemId);
      const replace = (item: ItemResponse) => (item.id === itemId ? body.item : item);
      memory.items = memory.items?.map(replace) ?? null;
      setItems((current) => current.map(replace));
      return body;
    },
    [api, memory],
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
    groups,
    items,
    lifeAreaFilter,
    loadItems,
    loading,
    markTended,
    refreshing,
    setLifeAreaFilter,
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
