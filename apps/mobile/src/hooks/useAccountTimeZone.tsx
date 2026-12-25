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
  /**
   * For showing days only. It can be out of date, so saves send the chosen calendar day and leave
   * the conversion to the server. Falls back to the device zone until the account's zone has loaded.
   */
  timeZone: string;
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
  const latestLoad = useRef<Promise<string> | null>(null);

  const setAccountTimeZone = useCallback((timeZone: string) => {
    latestLoad.current = null;
    setAccountZone(timeZone);
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: refreshKey only triggers a reload.
  useEffect(() => {
    const request = loadAccountTimeZone(api);
    latestLoad.current = request;
    request
      .then((timeZone) => {
        if (latestLoad.current === request) {
          setAccountTimeZone(timeZone);
        }
      })
      .catch(() => {
        // Keep showing the last known zone; the next tab change tries again.
      });
  }, [api, refreshKey, setAccountTimeZone]);

  const value = useMemo(
    () => ({ timeZone: accountZone ?? deviceTimeZone(), setAccountTimeZone }),
    [accountZone, setAccountTimeZone],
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
