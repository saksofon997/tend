import { findNextAvailabilityWindow, isInAvailabilityWindow } from "./availability";
import { compareForHome } from "./home-list";
import { computeStatus, daysSinceLastTended } from "./status";
import type {
  AvailabilityWindow,
  EligibleReminder,
  ReminderResult,
  TendItemInput,
  TendStatus,
} from "./types";

const REMINDER_STATUSES = new Set<TendStatus>(["getting_stale", "needs_attention"]);

function isReminderEligible(status: TendStatus): boolean {
  return REMINDER_STATUSES.has(status);
}

function toHomeListItem({ item, status, daysSinceLastTended }: EligibleReminder) {
  const { name, type, rhythmDays } = item;
  return { name, type, rhythmDays, status, daysSinceLastTended };
}

function buildReminder(
  item: TendItemInput,
  status: TendStatus,
  now: Date,
  visibility: EligibleReminder["visibility"],
  timeZone?: string,
): EligibleReminder {
  return {
    item,
    status,
    daysSinceLastTended: daysSinceLastTended(item.lastTendedAt, now, timeZone),
    emphasis: item.type === "must" ? "strong" : "normal",
    visibility,
  };
}

export function eligibleReminders(
  items: TendItemInput[],
  availability: AvailabilityWindow[],
  now: Date,
  timeZone?: string,
  statusNow: Date = now,
): ReminderResult {
  const inWindow = isInAvailabilityWindow(availability, now);
  const nextWindowAt = inWindow ? null : findNextAvailabilityWindow(availability, now);

  const reminders = items
    .filter((item) => !item.archivedAt)
    .map((item) => {
      const status = computeStatus({
        lastTendedAt: item.lastTendedAt,
        rhythmDays: item.rhythmDays,
        now: statusNow,
        timeZone,
      });

      if (!isReminderEligible(status)) {
        return null;
      }

      if (item.type === "must") {
        return buildReminder(item, status, statusNow, "now", timeZone);
      }

      if (availability.length === 0) {
        return buildReminder(item, status, statusNow, "now", timeZone);
      }

      return buildReminder(item, status, statusNow, inWindow ? "now" : "next_window", timeZone);
    })
    .filter((reminder): reminder is EligibleReminder => reminder !== null)
    .sort((left, right) => {
      if (left.visibility !== right.visibility) {
        return left.visibility === "now" ? -1 : 1;
      }

      return compareForHome(toHomeListItem(left), toHomeListItem(right));
    });

  return {
    reminders,
    nextWindowAt,
    inAvailabilityWindow: inWindow,
  };
}

export function remindersToSurfaceNow(result: ReminderResult): EligibleReminder[] {
  return result.reminders.filter((reminder) => reminder.visibility === "now");
}
