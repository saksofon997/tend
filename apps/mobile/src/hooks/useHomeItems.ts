import type { ItemResponse } from "@/types";
import { ApiError } from "@api/apiError";
import type { TendApi } from "@api/tendApi";
import { t } from "@i18n";
import { type LifeArea, compareForHome } from "@tend/domain";
import { mergeLoadedItems, replaceItem } from "@utils/homeItems";
import { getErrorMessage } from "@utils/networkError";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export function useHomeItems(api: TendApi) {
  const [items, setItems] = useState<ItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lifeAreaFilter, setLifeAreaFilter] = useState<LifeArea | null>(null);

  const [arrivingId, setArrivingId] = useState<string | null>(null);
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
    setArrivingId(item.id);
  }, []);

  const markTended = useCallback(
    async (itemId: string, rowClosed: Promise<void>) => {
      leaving.add(itemId);
      try {
        const body = await api.tendItem(itemId);
        await rowClosed;
        moveItem(body.item);
        return body;
      } finally {
        leaving.delete(itemId);
      }
    },
    [api, leaving, moveItem],
  );

  const undoTend = useCallback(
    async (eventId: string) => {
      try {
        const { item } = await api.deleteActivity(eventId);
        moveItem(item);
      } catch (undoError) {
        // A lost reply to an earlier Undo: the tend is already gone, so show what the server has.
        if (undoError instanceof ApiError && undoError.status === 404) {
          await loadItems();
          return;
        }
        throw undoError;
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

  const groups = useMemo(() => groupItemsByAttention(filteredItems), [filteredItems]);

  return {
    arrivingId,
    error,
    groups,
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
