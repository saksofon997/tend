import type { ItemResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import { t } from "@i18n";
import { type LifeArea, compareForHome } from "@tend/domain";
import { changesPlace, mergeLoadedItems, replaceItem } from "@utils/homeItems";
import { isTendPending, removeTend, sendTend } from "@utils/homeTends";
import { getErrorMessage } from "@utils/networkError";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export function useHomeItems(api: TendApi) {
  const [items, setItems] = useState<ItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lifeAreaFilter, setLifeAreaFilter] = useState<LifeArea | null>(null);

  const [arrivingId, setArrivingId] = useState<string | null>(null);
  const visibleItems = useRef<ItemResponse[]>([]);
  const leaving = useRef(new Set<string>()).current;

  const loadItems = useCallback(
    async (showRefreshing = false) => {
      if (showRefreshing) {
        setRefreshing(true);
      }

      setError(null);
      try {
        const body = await api.listItems();
        setItems((current) => mergeLoadedItems(current, body.items, leaving));
      } catch (loadError) {
        setError(getErrorMessage(loadError, t("errors.item.load")));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [api, leaving],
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

  // Only the render that moves a row should open its space, not a later mount of the same row.
  useEffect(() => {
    if (arrivingId) {
      setArrivingId(null);
    }
  }, [arrivingId]);

  const moveItem = useCallback((item: ItemResponse) => {
    setItems((current) => replaceItem(current, item));
    if (changesPlace(visibleItems.current, item)) {
      setArrivingId(item.id);
    }
  }, []);

  const markTended = useCallback(
    async (itemId: string, rowClosed: Promise<void>) => {
      leaving.add(itemId);
      try {
        const body = await sendTend(api, itemId);
        await rowClosed;
        moveItem(body.item);
        return body;
      } finally {
        leaving.delete(itemId);
      }
    },
    [api, leaving, moveItem],
  );

  const isTending = useCallback(
    (itemId: string) => leaving.has(itemId) || isTendPending(api, itemId),
    [api, leaving],
  );

  const undoTend = useCallback(
    async (eventId: string) => {
      const item = await removeTend(api, eventId);
      if (item) {
        moveItem(item);
      } else {
        await loadItems();
      }
    },
    [api, loadItems, moveItem],
  );

  const filteredItems = useMemo(() => {
    if (!lifeAreaFilter) {
      return items;
    }

    return items.filter((item) => item.lifeArea === lifeAreaFilter);
  }, [items, lifeAreaFilter]);

  visibleItems.current = filteredItems;

  const groups = useMemo(() => groupItemsByAttention(filteredItems), [filteredItems]);

  return {
    arrivingId,
    error,
    groups,
    isTending,
    items,
    lifeAreaFilter,
    loadItems,
    loading,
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
