import type { TendApi } from "@api/tendApi";
import { deviceTimeZone, loadAccountTimeZone } from "@utils/timezone";
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

interface AccountTimeZone {
  /** For display. Falls back to the device zone until the account's zone has loaded. */
  timeZone: string;
  /** For saving. Waits for the account's zone and rejects when it cannot be known. */
  resolveTimeZone: () => Promise<string>;
  setAccountTimeZone: (timeZone: string) => void;
}

const AccountTimeZoneContext = createContext<AccountTimeZone | null>(null);

export function AccountTimeZoneProvider({
  api,
  refreshKey,
  children,
}: {
  api: TendApi;
  /** Reloads the zone when it changes, since it can also be edited on the web. */
  refreshKey: string;
  children: ReactNode;
}) {
  const [accountZone, setAccountZone] = useState<string | null>(null);
  const knownZone = useRef<string | null>(null);
  const latestLoad = useRef<Promise<string> | null>(null);

  const setAccountTimeZone = useCallback((timeZone: string) => {
    latestLoad.current = null;
    knownZone.current = timeZone;
    setAccountZone(timeZone);
  }, []);

  const load = useCallback(() => {
    const request = loadAccountTimeZone(api);
    latestLoad.current = request;
    request
      .then((timeZone) => {
        if (latestLoad.current === request) {
          setAccountTimeZone(timeZone);
        }
      })
      .catch(() => {
        if (latestLoad.current === request) {
          latestLoad.current = null;
        }
      });
    return request;
  }, [api, setAccountTimeZone]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: refreshKey only triggers a reload.
  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  const resolveTimeZone = useCallback(async () => {
    if (latestLoad.current) {
      try {
        return await latestLoad.current;
      } catch (loadError) {
        if (!knownZone.current) {
          throw loadError;
        }
      }
    }
    return knownZone.current ?? load();
  }, [load]);

  const value = useMemo(
    () => ({ timeZone: accountZone ?? deviceTimeZone(), resolveTimeZone, setAccountTimeZone }),
    [accountZone, resolveTimeZone, setAccountTimeZone],
  );

  return (
    <AccountTimeZoneContext.Provider value={value}>{children}</AccountTimeZoneContext.Provider>
  );
}

export function useAccountTimeZone() {
  const value = useContext(AccountTimeZoneContext);
  if (!value) {
    throw new Error("useAccountTimeZone needs an AccountTimeZoneProvider");
  }
  return value;
}
