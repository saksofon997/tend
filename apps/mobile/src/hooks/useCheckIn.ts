import type { TendApi } from "@api/tendApi";
import { t } from "@i18n";
import type { CheckInPeriod, CheckInSummary } from "@tend/domain";
import { getErrorMessage } from "@utils/networkError";
import { useCallback, useEffect, useRef, useState } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollView } from "react-native";

export type CheckInState = {
  period: CheckInPeriod;
  summary: CheckInSummary | null;
  error: string | null;
  loading: boolean;
  refreshing: boolean;
};

function pendingState(period: CheckInPeriod): CheckInState {
  return { period, summary: null, error: null, loading: true, refreshing: false };
}

export function createCheckInLoader(
  setState: (update: (state: CheckInState) => CheckInState) => void,
) {
  let latestRequest = 0;

  return {
    cancel() {
      latestRequest += 1;
    },
    async load(api: Pick<TendApi, "listCheckIn">, period: CheckInPeriod, refreshing = false) {
      latestRequest += 1;
      const request = latestRequest;
      setState((state) => ({
        ...(state.period === period ? state : pendingState(period)),
        error: null,
        refreshing,
      }));
      try {
        const { summary } = await api.listCheckIn(period);
        if (request === latestRequest) {
          setState(() => ({ ...pendingState(period), summary, loading: false }));
        }
      } catch (loadError) {
        if (request === latestRequest) {
          const error = getErrorMessage(loadError, t("errors.checkIn.load"));
          setState((state) => ({ ...state, error, loading: false, refreshing: false }));
        }
      }
    },
  };
}

export function selectCheckIn(state: CheckInState, period: CheckInPeriod) {
  return state.period === period ? state : pendingState(period);
}

export interface CheckInMemory {
  period: CheckInPeriod;
  scrollY: number;
  loaded: { period: CheckInPeriod; summary: CheckInSummary } | null;
}

export function createCheckInMemory(): CheckInMemory {
  return { period: "week", scrollY: 0, loaded: null };
}

export function useCheckIn(api: TendApi, memory: CheckInMemory, historyRevision: number) {
  const [period, setPeriod] = useState(memory.period);
  const [state, setState] = useState<CheckInState>(() =>
    memory.loaded?.period === memory.period
      ? { ...pendingState(memory.period), summary: memory.loaded.summary, loading: false }
      : pendingState(memory.period),
  );
  const [loader] = useState(() =>
    createCheckInLoader((update) =>
      setState((current) => {
        const next = update(current);
        if (next.summary) {
          memory.loaded = { period: next.period, summary: next.summary };
        }
        return next;
      }),
    ),
  );
  const shown = selectCheckIn(state, period);
  const { summary } = shown;
  const scrollRef = useRef<ScrollView>(null);
  const pendingScrollY = useRef(memory.scrollY);

  const refresh = useCallback(() => loader.load(api, period, true), [loader, api, period]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a history edit must reload the period
  useEffect(() => {
    loader.load(api, period);
    return loader.cancel;
  }, [loader, api, period, historyRevision]);

  const selectPeriod = useCallback(
    (next: CheckInPeriod) => {
      memory.period = next;
      setPeriod(next);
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
    ...shown,
    period,
    refresh,
    scrollRef,
    scrollHandlers: { onContentSizeChange, onScroll, onScrollBeginDrag },
    selectPeriod,
  };
}
