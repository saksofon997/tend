import type { TendApi } from "@api/tendApi";
import { t } from "@i18n";
import type { CheckInPeriod, CheckInSummary } from "@tend/domain";
import { getErrorMessage } from "@utils/networkError";
import { useCallback, useEffect, useState } from "react";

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

export function useCheckIn(api: TendApi, period: CheckInPeriod) {
  const [state, setState] = useState(() => pendingState(period));
  const [loader] = useState(() => createCheckInLoader(setState));

  const refresh = useCallback(() => loader.load(api, period, true), [loader, api, period]);

  useEffect(() => {
    loader.load(api, period);
    return loader.cancel;
  }, [loader, api, period]);

  return { ...selectCheckIn(state, period), refresh };
}
