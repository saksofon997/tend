import { parseTimeToMinutes } from "@tend/domain";

type Interval = { startTime: string; endTime: string };
type DayInterval = Interval & { dayOfWeek: number };

export function isIntervalValid({ startTime, endTime }: Interval): boolean {
  return parseTimeToMinutes(endTime) > parseTimeToMinutes(startTime);
}

export function daysWithInvalidIntervals(windows: DayInterval[]): number[] {
  const days = windows
    .filter((window) => !isIntervalValid(window))
    .map(({ dayOfWeek }) => dayOfWeek);
  return [...new Set(days)];
}

export function summarizeDayHours(windows: Interval[]): string {
  return [...windows]
    .sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime))
    .map(({ startTime, endTime }) => `${startTime}–${endTime}`)
    .join(", ");
}

export type SaveBarMessage = "invalid" | "error" | "saved" | null;

export function saveBarState({
  error,
  hasChanges,
  hasInvalidIntervals,
  saving,
  success,
}: {
  error: string | null;
  hasChanges: boolean;
  hasInvalidIntervals: boolean;
  saving: boolean;
  success: boolean;
}) {
  const showAction = hasChanges || saving;
  let message: SaveBarMessage = null;

  if (hasInvalidIntervals) {
    message = "invalid";
  } else if (error) {
    message = "error";
  } else if (success && !hasChanges) {
    message = "saved";
  }

  return {
    visible: showAction || message !== null,
    showAction,
    canSave: hasChanges && !saving && !hasInvalidIntervals,
    message,
  };
}
