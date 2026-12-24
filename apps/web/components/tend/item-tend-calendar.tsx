"use client";

import { Calendar } from "@/components/ui/calendar";
import {
  calendarDateFromLocalDate,
  localDateFromCalendarDate,
  nextVisibleMonth,
} from "@/lib/design/calendar-date";
import { formatCalendarMonthLabel, formatDatePickerLabel } from "@/lib/design/relative-time";
import { useI18n } from "@/lib/i18n/client";
import { WEEKDAY_TRANSLATION_KEYS } from "@/lib/i18n/labels";
import { cn } from "@/lib/utils";
import { firstWeekday } from "@tend/domain";
import { createContext, useContext, useMemo } from "react";
import type { DayButtonProps } from "react-day-picker";

interface ItemTendCalendarProps {
  year: number;
  month: number;
  selectedDate: string | null;
  today: string;
  tendedDates: Set<string>;
  onSelect: (date: string) => void;
  onMonthChange: (next: { year: number; month: number }) => void;
}

const CalendarContext = createContext<{
  tendedDates: Set<string>;
  today: string;
  locale: "en" | "sr";
  tendedLabel: string;
}>({
  tendedDates: new Set(),
  today: "",
  locale: "en",
  tendedLabel: "",
});

function TendDayButton({ day, modifiers, className, ...props }: DayButtonProps) {
  const context = useContext(CalendarContext);
  const date = calendarDateFromLocalDate(day.date);
  const tended = context.tendedDates.has(date);
  const label = `${formatDatePickerLabel(date, context.locale)}${tended ? `, ${context.tendedLabel}` : ""}`;

  return (
    <button
      {...props}
      type="button"
      aria-label={label}
      aria-pressed={modifiers.selected}
      className={cn(
        className,
        "flex h-11 w-full flex-col items-center justify-center gap-0.5 rounded-md border border-transparent text-sm leading-none hover:bg-[var(--tend-bg-subtle)]",
        tended && "bg-[var(--tend-primary-muted)] font-medium text-[var(--tend-status-fresh)]",
        date === context.today && "border-[var(--tend-border-focus)] font-medium",
        modifiers.selected && "ring-2 ring-[var(--tend-primary)]",
      )}
    >
      <span>{day.date.getDate()}</span>
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          tended ? "bg-[var(--tend-primary)]" : "bg-transparent",
        )}
      />
    </button>
  );
}

export function ItemTendCalendar({
  year,
  month,
  selectedDate,
  today,
  tendedDates,
  onSelect,
  onMonthChange,
}: ItemTendCalendarProps) {
  const { locale, t } = useI18n();
  const displayedMonth = useMemo(() => new Date(year, month - 1, 1), [month, year]);
  const selected = selectedDate ? localDateFromCalendarDate(selectedDate) : undefined;

  return (
    <CalendarContext.Provider
      value={{ tendedDates, today, locale, tendedLabel: t("items.detail.calendar.tended") }}
    >
      <Calendar
        weekStartsOn={firstWeekday(locale)}
        mode="single"
        showOutsideDays={false}
        month={displayedMonth}
        selected={selected}
        onMonthChange={(nextMonth) => {
          const next = nextVisibleMonth({ year, month }, nextMonth);
          if (next) {
            onMonthChange(next);
          }
        }}
        onSelect={(date) => {
          if (date) {
            onSelect(calendarDateFromLocalDate(date));
          }
        }}
        formatters={{
          formatCaption: (date) => formatCalendarMonthLabel(date, locale),
          formatWeekdayName: (date) =>
            t(WEEKDAY_TRANSLATION_KEYS[date.getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6]).slice(0, 2),
        }}
        labels={{
          labelPrevious: () => t("calendar.previousMonth"),
          labelNext: () => t("calendar.nextMonth"),
        }}
        className="w-full"
        classNames={{
          root: "relative w-full",
          months: "flex w-full flex-col",
          month: "gap-2",
          month_grid: "w-full",
          weekdays: "flex w-full",
          week: "mt-1.5 flex w-full gap-1.5",
          weekday: "flex-1 px-0.5 text-center text-muted-foreground text-xs",
          day: "min-w-0 flex-1 p-0",
          day_button: "h-auto w-full bg-transparent p-0 hover:bg-transparent",
          selected: "bg-transparent text-foreground",
          today: "bg-transparent",
        }}
        components={{
          DayButton: TendDayButton,
        }}
      />
    </CalendarContext.Provider>
  );
}
