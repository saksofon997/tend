import type { AvailabilityWindowResponse } from "@/types";
import { ApiError } from "@api/apiError";
import type { TendApi } from "@api/tendApi";
import { t } from "@i18n";
import type { AvailabilityWindow } from "@tend/domain";
import { getErrorMessage } from "@utils/networkError";
import { normalizeTimeValue } from "@utils/timeOptions";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type EditableWindow = {
  key: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
};

type LoadState = "loading" | "failed" | "ready";

export function useAvailabilityWindows(api: TendApi) {
  const [windows, setWindows] = useState<EditableWindow[]>([]);
  const [savedWindows, setSavedWindows] = useState<EditableWindow[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const latestLoad = useRef(0);
  const savePending = useRef(false);

  const loadAvailability = useCallback(async () => {
    latestLoad.current += 1;
    const load = latestLoad.current;
    setLoadState("loading");

    try {
      const body = await api.listAvailability();
      const editable = body.windows.map(toEditableWindow);
      if (load !== latestLoad.current) {
        return;
      }
      setWindows(editable);
      setSavedWindows(editable);
      setLoadState("ready");
    } catch {
      if (load === latestLoad.current) {
        setLoadState("failed");
      }
    }
  }, [api]);

  useEffect(() => {
    void loadAvailability();
    return () => {
      latestLoad.current += 1;
    };
  }, [loadAvailability]);

  // The save response replaces local windows, so an edit made while it is pending would vanish.
  const editWindows = useCallback(
    (edit: (current: EditableWindow[]) => EditableWindow[]) => {
      if (loadState !== "ready" || savePending.current) {
        return;
      }
      setSuccess(false);
      setWindows(edit);
    },
    [loadState],
  );

  const addWindow = useCallback(
    (dayOfWeek: number) => {
      editWindows((current) => [
        ...current,
        {
          key: `new-${dayOfWeek}-${Date.now()}`,
          dayOfWeek,
          startTime: "18:00",
          endTime: "20:00",
        },
      ]);
    },
    [editWindows],
  );

  const updateWindow = useCallback(
    (key: string, patch: Partial<EditableWindow>) => {
      editWindows((current) =>
        current.map((window) => (window.key === key ? { ...window, ...patch } : window)),
      );
    },
    [editWindows],
  );

  const removeWindow = useCallback(
    (key: string) => {
      editWindows((current) => current.filter((window) => window.key !== key));
    },
    [editWindows],
  );

  // PUT replaces the whole schedule, so it must never run without a loaded one.
  const saveWindows = useCallback(async () => {
    if (loadState !== "ready" || savePending.current) {
      return;
    }

    savePending.current = true;
    setSaving(true);
    setSaveError(null);
    setSuccess(false);

    const payload: AvailabilityWindow[] = windows.map(({ dayOfWeek, startTime, endTime }) => ({
      dayOfWeek,
      startTime: normalizeTimeValue(startTime),
      endTime: normalizeTimeValue(endTime),
    }));

    try {
      const body = await api.saveAvailability(payload);
      const editable = body.windows.map(toEditableWindow);
      setWindows(editable);
      setSavedWindows(editable);
      setSuccess(true);
    } catch (error) {
      setSaveError(
        isUnreachable(error)
          ? t("availability.saveFailed.unreachable")
          : getErrorMessage(error, t("errors.availability.save")),
      );
    } finally {
      savePending.current = false;
      setSaving(false);
    }
  }, [api, loadState, windows]);

  const hasChanges = JSON.stringify(windows) !== JSON.stringify(savedWindows);
  const byDay = useMemo(() => groupWindowsByDay(windows), [windows]);

  return {
    addWindow,
    byDay,
    hasChanges,
    isEmpty: windows.length === 0,
    loadState,
    removeWindow,
    retryLoad: loadAvailability,
    saveError,
    saveWindows,
    saving,
    success,
    updateWindow,
  };
}

// TendApi reports network failures and timeouts as status 0 with an English diagnostic message.
function isUnreachable(error: unknown): boolean {
  return error instanceof ApiError && error.status === 0;
}

function toEditableWindow(window: AvailabilityWindowResponse): EditableWindow {
  return {
    key: window.id,
    dayOfWeek: window.dayOfWeek,
    startTime: window.startTime,
    endTime: window.endTime,
  };
}

function groupWindowsByDay(windows: EditableWindow[]) {
  const grouped = new Map<number, EditableWindow[]>();

  for (let day = 0; day < 7; day += 1) {
    grouped.set(day, []);
  }

  for (const window of windows) {
    grouped.get(window.dayOfWeek)?.push(window);
  }

  return grouped;
}
