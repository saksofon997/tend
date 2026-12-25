import type { TendEventResponse } from "@/types";
import { t } from "@i18n";
import { calendarDateString } from "@tend/domain";
import { dateLocale, formatDateInSentence, formatDisplayDate } from "@utils/dates";

function formatTime(value: string, timeZone: string, withSeconds = false) {
  return new Intl.DateTimeFormat(dateLocale(), {
    hour: "numeric",
    minute: "2-digit",
    second: withSeconds ? "2-digit" : undefined,
    timeZone,
  }).format(new Date(value));
}

export function tendEventRows(
  events: TendEventResponse[],
  timeZone: string,
  dayCounts: Record<string, number> = {},
) {
  const dated = events.map((event) => ({
    id: event.id,
    tendedAt: event.tendedAt,
    day: calendarDateString(new Date(event.tendedAt), timeZone),
    minute: formatTime(event.tendedAt, timeZone),
  }));

  return dated.map(({ id, tendedAt, day, minute }) => {
    const sameDay = dated.filter((other) => other.day === day);
    const keepsDay = (dayCounts[day] ?? sameDay.length) > 1;
    const sharesMinute = sameDay.some((other) => other.id !== id && other.minute === minute);
    const time = keepsDay ? formatTime(tendedAt, timeZone, sharesMinute) : null;
    return {
      id,
      keepsDay,
      label: time ? `${formatDateInSentence(day)} · ${time}` : formatDisplayDate(day),
      when: time
        ? t("items.detail.tend.at", { date: formatDateInSentence(day), time })
        : formatDateInSentence(day),
    };
  });
}

export function tendRemovalCopy({ when, keepsDay }: { when: string; keepsDay: boolean }) {
  return {
    accessibilityLabel: t("items.detail.tend.removeNamed", { when }),
    title: t("items.detail.tend.confirmRemove.title"),
    message: t(
      keepsDay
        ? "items.detail.tend.confirmRemove.messageKeepsDay"
        : "items.detail.tend.confirmRemove.message",
      { when },
    ),
    confirmLabel: t("items.detail.tend.remove"),
  };
}

export function dayRemovalCopy(day: string, count: number | undefined) {
  const params = { date: formatDateInSentence(day), count: count ?? 0 };
  const scope = count === undefined ? "" : count === 1 ? "One" : "Many";

  return {
    accessibilityLabel: t(`items.detail.calendar.removeDayNamed${scope}`, params),
    title: t("items.detail.calendar.confirmRemoveDay.title"),
    message: t(`items.detail.calendar.confirmRemoveDay.message${scope}`, params),
    confirmLabel: t("items.detail.calendar.removeDay"),
  };
}

export function removalButtons(confirmLabel: string, onConfirm: () => void) {
  return [
    { text: t("common.cancel"), style: "cancel" as const },
    { text: confirmLabel, style: "destructive" as const, onPress: onConfirm },
  ];
}
