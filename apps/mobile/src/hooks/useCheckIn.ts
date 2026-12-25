import type { TendApi } from "@api/tendApi";
import { t } from "@i18n";
import type { CheckInPeriod, CheckInSummary } from "@tend/domain";
import { getErrorMessage } from "@utils/networkError";
import { useCallback, useEffect, useRef, useState } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollView } from "react-native";

export interface CheckInMemory {
  period: CheckInPeriod;
  scrollY: number;
  loaded: { period: CheckInPeriod; summary: CheckInSummary } | null;
}

export function createCheckInMemory(): CheckInMemory {
  return { period: "week", scrollY: 0, loaded: null };
}

export function useCheckIn(api: TendApi, memory: CheckInMemory, historyRevision: number) {
  const cached = memory.loaded?.period === memory.period ? memory.loaded.summary : null;
  const [period, setPeriod] = useState(memory.period);
  const [summary, setSummary] = useState(cached);
  const [loading, setLoading] = useState(cached === null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);
  const scrollRef = useRef<ScrollView>(null);
  const pendingScrollY = useRef(memory.scrollY);

  const load = useCallback(
    async (showRefreshing = false) => {
      latestRequest.current += 1;
      const request = latestRequest.current;
      if (showRefreshing) {
        setRefreshing(true);
      }

      setError(null);
      try {
        const body = await api.listCheckIn(period);
        if (request !== latestRequest.current) {
          return;
        }
        memory.loaded = { period, summary: body.summary };
        setSummary(body.summary);
      } catch (loadError) {
        if (request !== latestRequest.current) {
          return;
        }
        setError(getErrorMessage(loadError, t("errors.checkIn.load")));
      }
      setLoading(false);
      setRefreshing(false);
    },
    [api, memory, period],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: a history edit must reload the period
  useEffect(() => {
    load();
    return () => {
      latestRequest.current += 1;
    };
  }, [load, historyRevision]);

  const selectPeriod = useCallback(
    (next: CheckInPeriod) => {
      if (next === memory.period) {
        return;
      }
      memory.period = next;
      setPeriod(next);
      setLoading(true);
    },
    [memory],
  );

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      memory.scrollY = event.nativeEvent.contentOffset.y;
    },
    [memory],
  );

  const onScrollBeginDrag = useCallback(() => {
    pendingScrollY.current = 0;
  }, []);

  // The saved offset only fits once the summary, not its skeleton, has been laid out.
  const onContentSizeChange = useCallback(() => {
    if (summary && pendingScrollY.current > 0) {
      scrollRef.current?.scrollTo({ y: pendingScrollY.current, animated: false });
      pendingScrollY.current = 0;
    }
  }, [summary]);

  return {
    error,
    loading,
    period,
    refresh: () => load(true),
    refreshing,
    scrollRef,
    scrollHandlers: { onContentSizeChange, onScroll, onScrollBeginDrag },
    selectPeriod,
    summary,
  };
}
