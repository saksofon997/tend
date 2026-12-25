import { WEEKDAYS, todayDateInputValue } from "@/constants";
import { colors, fonts, radius, spacing, thoughtRadius } from "@/theme";
import type { ItemDetailResponse, ItemResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import { BackLink } from "@components/back-link";
import { SharedWithBadge, StatusBadge, TypeBadge } from "@components/badges";
import { LifeAreaTile } from "@components/life-area-icon";
import { MarkTendedButton } from "@components/mark-tended-button";
import { SceneBackground } from "@components/scene-background";
import { SecondaryButton } from "@components/secondary-button";
import { StatRow } from "@components/stat-row";
import { getLocale, lifeAreaLabel, t } from "@i18n";
import {
  calendarDateString,
  firstWeekday,
  formatCalendarDate,
  serbianDayForms,
  shiftYearMonth,
  weekOrder,
  zonedCalendarDayNoon,
} from "@tend/domain";
import { dateLocale, formatDateInSentence, formatDisplayDate } from "@utils/dates";
import { getErrorMessage } from "@utils/networkError";
import { formatRelativeFromDays } from "@utils/relativeTime";
import { formatRhythm } from "@utils/rhythm";
import { CalendarPlus, ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const RECENT_EVENTS_SHOWN = 5;

interface ItemDetailScreenProps {
  api: TendApi;
  item: ItemResponse;
  onClose: () => void;
  onEdit: (item: ItemResponse) => void;
  onChanged: () => void | Promise<void>;
}

function monthLabel(year: number, month: number) {
  return new Intl.DateTimeFormat(dateLocale(), { month: "long", year: "numeric" }).format(
    new Date(year, month - 1, 1),
  );
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

export function ItemDetailScreen({ api, item, onClose, onEdit, onChanged }: ItemDetailScreenProps) {
  const [detail, setDetail] = useState<ItemDetailResponse | null>(null);
  const [timeZone, setTimeZone] = useState("UTC");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(todayDateInputValue());
  const todayRef = useRef(today);
  todayRef.current = today;
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const [year, month] = todayDateInputValue().split("-").map(Number);
    return { year: year ?? new Date().getFullYear(), month: month ?? new Date().getMonth() + 1 };
  });
  const [selectedDate, setSelectedDate] = useState(todayDateInputValue());

  const loadDetail = useCallback(async () => {
    setError(null);
    try {
      const [nextDetail, settings] = await Promise.all([api.getItem(item.id), api.getSettings()]);
      const nextTimeZone = settings.settings.timezone || "UTC";
      const nextToday = calendarDateString(new Date(), nextTimeZone);
      setDetail(nextDetail);
      setTimeZone(nextTimeZone);
      setToday(nextToday);
      setSelectedDate((current) => (current === todayRef.current ? nextToday : current));
      setVisibleMonth((current) => {
        const [deviceYear, deviceMonth] = todayDateInputValue().split("-").map(Number);
        if (current.year !== deviceYear || current.month !== deviceMonth) {
          return current;
        }

        const [year, month] = nextToday.split("-").map(Number);
        return { year: year ?? current.year, month: month ?? current.month };
      });
    } catch (loadError) {
      setError(getErrorMessage(loadError, t("errors.item.load")));
    } finally {
      setLoading(false);
    }
  }, [api, item.id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const currentItem = detail?.item ?? item;
  const regularity = detail?.regularity;
  const events = detail?.recentEvents ?? [];
  const tendedDates = useMemo(() => new Set(regularity?.tendedDates ?? []), [regularity]);

  const shownEvents = showAllEvents ? events : events.slice(0, RECENT_EVENTS_SHOWN);
  const selectedTended = tendedDates.has(selectedDate);
  const sentenceDate = formatDateInSentence(selectedDate);
  const mustAttention = currentItem.type === "must" && currentItem.status === "needs_attention";

  async function change(action: () => Promise<unknown>, fallback: string) {
    setPending(true);
    setError(null);
    try {
      await action();
      await loadDetail();
      await onChanged();
    } catch (changeError) {
      setError(getErrorMessage(changeError, fallback));
    } finally {
      setPending(false);
    }
  }

  function addSelectedDay() {
    const tendedAt =
      selectedDate === today
        ? undefined
        : zonedCalendarDayNoon(selectedDate, timeZone).toISOString();
    void change(() => api.tendItem(currentItem.id, tendedAt), t("errors.item.mark"));
  }

  function confirmRemove(
    title: string,
    message: string,
    remove: () => Promise<unknown>,
    fallback: string,
  ) {
    Alert.alert(title, message, [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("items.detail.calendar.removeDay"),
        style: "destructive",
        onPress: () => void change(remove, fallback),
      },
    ]);
  }

  function confirmRemoveEvent(eventId: string) {
    confirmRemove(
      t("activity.deleteConfirm.title"),
      t("activity.deleteConfirm.message"),
      () => api.deleteActivity(eventId),
      t("errors.activity.delete"),
    );
  }

  async function removeSelectedDay() {
    try {
      await api.removeItemDay(currentItem.id, selectedDate);
    } catch {
      // API error messages are English only, so they would bypass the chosen language.
      throw new Error(t("errors.item.removeDay"));
    }
  }

  function confirmRemoveSelectedDay() {
    confirmRemove(
      t("items.detail.calendar.confirmRemoveDay.title"),
      t("items.detail.calendar.confirmRemoveDay.message", { date: sentenceDate }),
      removeSelectedDay,
      t("errors.item.removeDay"),
    );
  }

  const leadingBlanks =
    (new Date(visibleMonth.year, visibleMonth.month - 1, 1).getDay() -
      firstWeekday(getLocale()) +
      7) %
    7;
  const dayCount = daysInMonth(visibleMonth.year, visibleMonth.month);
  const cells = [
    ...Array.from({ length: leadingBlanks }, (_, index) => ({ key: `empty-${index}`, day: null })),
    ...Array.from({ length: dayCount }, (_, index) => {
      const day = index + 1;
      const date = formatCalendarDate(visibleMonth.year, visibleMonth.month, day);
      return { key: date, day, date };
    }),
  ];

  return (
    <SafeAreaView style={styles.screen}>
      <SceneBackground />
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <BackLink label={t("nav.home")} onPress={onClose} />
          <Text style={styles.title}>{currentItem.name}</Text>
        </View>

        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}

        <View style={[styles.card, mustAttention ? styles.mustAttentionCard : null]}>
          <View style={styles.summary}>
            <LifeAreaTile
              area={currentItem.lifeArea}
              status={currentItem.status}
              raised={mustAttention}
            />
            <View style={styles.summaryText}>
              <Text style={styles.lastTended}>
                {formatRelativeFromDays(currentItem.daysSinceLastTended)}
              </Text>
              <Text style={styles.metaText}>
                {formatRhythm(currentItem.rhythmDays)}
                {currentItem.lifeArea ? ` · ${lifeAreaLabel(currentItem.lifeArea)}` : ""}
              </Text>
              <View style={styles.badges}>
                <StatusBadge status={currentItem.status} raised={mustAttention} />
                <TypeBadge type={currentItem.type} raised={mustAttention} />
                {currentItem.sharedWith ? (
                  <SharedWithBadge displayName={currentItem.sharedWith.displayName} />
                ) : null}
              </View>
            </View>
          </View>
          <View style={styles.actions}>
            <MarkTendedButton
              fill
              pending={pending}
              onPress={() => void change(() => api.tendItem(currentItem.id), t("errors.item.mark"))}
            />
            <SecondaryButton
              Icon={Pencil}
              label={t("common.edit")}
              accessibilityLabel={t("items.detail.editAction")}
              onPress={() => onEdit(currentItem)}
            />
          </View>
        </View>

        <View style={styles.card}>
          {regularity ? (
            <View style={styles.stats}>
              <StatRow
                stats={[
                  {
                    label: t("items.detail.stats.thisMonth"),
                    value: String(regularity.tendedDaysThisMonth),
                    unit: dayUnit(regularity.tendedDaysThisMonth),
                  },
                  regularity.typicalGapDays === null
                    ? { label: t("items.detail.stats.usualGap"), value: "–" }
                    : {
                        label: t("items.detail.stats.usualGap"),
                        value: String(regularity.typicalGapDays),
                        unit: dayUnit(regularity.typicalGapDays),
                      },
                  {
                    label: t("items.detail.stats.total"),
                    value: String(regularity.tendedDayCount),
                    unit: dayUnit(regularity.tendedDayCount),
                  },
                ]}
              />
            </View>
          ) : loading ? (
            <ActivityIndicator color={colors.primary} />
          ) : null}

          <View style={styles.monthHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("calendar.previousMonth")}
              onPress={() =>
                setVisibleMonth((current) => shiftYearMonth(current.year, current.month, -1))
              }
              style={styles.monthNav}
            >
              <ChevronLeft size={18} color={colors.text} />
            </Pressable>
            <Text style={styles.monthLabel}>
              {monthLabel(visibleMonth.year, visibleMonth.month)}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("calendar.nextMonth")}
              onPress={() =>
                setVisibleMonth((current) => shiftYearMonth(current.year, current.month, 1))
              }
              style={styles.monthNav}
            >
              <ChevronRight size={18} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {weekOrder(WEEKDAYS, getLocale()).map((key) => (
              <Text key={key} style={styles.weekday}>
                {t(key).slice(0, 2)}
              </Text>
            ))}
          </View>
          <View style={styles.grid}>
            {cells.map((cell) =>
              cell.day === null ? (
                <View key={cell.key} style={styles.dayCell} />
              ) : (
                <Pressable
                  key={cell.key}
                  accessibilityRole="button"
                  accessibilityLabel={
                    tendedDates.has(cell.date ?? "")
                      ? `${formatDisplayDate(cell.date ?? today)}, ${t("items.detail.calendar.tended")}`
                      : formatDisplayDate(cell.date ?? today)
                  }
                  accessibilityState={{ selected: cell.date === selectedDate }}
                  onPress={() => setSelectedDate(cell.date ?? today)}
                  style={[
                    styles.dayCell,
                    tendedDates.has(cell.date ?? "") ? styles.dayTended : null,
                    cell.date === today ? styles.dayToday : null,
                    cell.date === selectedDate ? styles.daySelected : null,
                  ]}
                >
                  <Text style={styles.dayNumber}>{cell.day}</Text>
                  <View
                    style={[
                      styles.dayDot,
                      tendedDates.has(cell.date ?? "") ? styles.dayDotOn : null,
                    ]}
                  />
                </Pressable>
              ),
            )}
          </View>
          <View style={styles.selectedDay}>
            <Text accessibilityLiveRegion="polite" style={[styles.metaText, styles.selectedText]}>
              {t(
                selectedDate > today
                  ? "items.detail.calendar.selectedFuture"
                  : selectedTended
                    ? "items.detail.calendar.selectedTended"
                    : "items.detail.calendar.selectedEmpty",
                { date: sentenceDate },
              )}
            </Text>
            {!regularity ? null : !selectedTended && selectedDate <= today ? (
              <SecondaryButton
                Icon={CalendarPlus}
                label={t("items.detail.calendar.addDay")}
                disabled={pending}
                onPress={addSelectedDay}
              />
            ) : selectedTended ? (
              <SecondaryButton
                Icon={Trash2}
                label={t("items.detail.calendar.removeDay")}
                disabled={pending}
                onPress={confirmRemoveSelectedDay}
              />
            ) : null}
          </View>
        </View>

        <Text style={styles.sectionTitle}>{t("items.detail.recentEvents.title")}</Text>
        {events.length === 0 && !loading ? (
          <Text style={styles.metaText}>{t("items.detail.noEvents")}</Text>
        ) : null}
        {events.length > 0 ? (
          <View style={styles.eventList}>
            {shownEvents.map((event, index) => {
              const date = formatDisplayDate(
                calendarDateString(new Date(event.tendedAt), timeZone),
              );
              return (
                <View
                  key={event.id}
                  style={[styles.eventRow, index > 0 ? styles.eventDivider : null]}
                >
                  <Text style={styles.eventDate}>{date}</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${t("items.detail.calendar.removeDay")}: ${date}`}
                    disabled={pending}
                    onPress={() => confirmRemoveEvent(event.id)}
                    style={styles.monthNav}
                  >
                    <Trash2 size={16} strokeWidth={1.5} color={colors.textMuted} />
                  </Pressable>
                </View>
              );
            })}
            {events.length > RECENT_EVENTS_SHOWN ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: showAllEvents }}
                onPress={() => setShowAllEvents((current) => !current)}
                style={[styles.showMore, styles.eventDivider]}
              >
                <Text style={styles.showMoreText}>
                  {t(showAllEvents ? "common.showLess" : "common.showMore")}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function dayUnit(count: number) {
  return t(count === 1 ? "unit.day" : "unit.days", serbianDayForms(count));
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: "row",
    gap: spacing.md,
  },
  summaryText: {
    flex: 1,
    minWidth: 0,
  },
  lastTended: {
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
    lineHeight: 21,
  },
  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  selectedDay: {
    alignItems: "center",
    borderTopColor: colors.borderSubtle,
    borderTopWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 60,
    paddingTop: spacing.md,
  },
  selectedText: {
    flex: 1,
  },
  eventList: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    ...thoughtRadius,
  },
  eventDivider: {
    borderTopColor: colors.borderSubtle,
    borderTopWidth: 1,
  },
  eventDate: {
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 14,
  },
  showMore: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  showMoreText: {
    color: colors.primary,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
  screen: {
    backgroundColor: colors.bg,
    flex: 1,
  },
  content: {
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 38,
  },
  error: {
    color: colors.vermilion,
    fontFamily: fonts.body,
    fontSize: 14,
  },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg,
    ...thoughtRadius,
  },
  mustAttentionCard: {
    backgroundColor: colors.mustBg,
  },
  metaText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  sectionTitle: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 22,
    marginTop: spacing.sm,
  },
  stats: {
    borderBottomColor: colors.borderSubtle,
    borderBottomWidth: 1,
    paddingBottom: spacing.lg,
  },
  monthHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  monthNav: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  monthLabel: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 18,
    textTransform: "capitalize",
  },
  weekRow: {
    flexDirection: "row",
  },
  weekday: {
    color: colors.textMuted,
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    textAlign: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    alignItems: "center",
    borderColor: "transparent",
    borderRadius: radius.md,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: "14.28%",
  },
  dayTended: {
    backgroundColor: colors.primaryMuted,
  },
  dayToday: {
    borderColor: colors.sage,
  },
  daySelected: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  dayNumber: {
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 14,
  },
  dayDot: {
    backgroundColor: "transparent",
    borderRadius: 3,
    height: 6,
    marginTop: 2,
    width: 6,
  },
  dayDotOn: {
    backgroundColor: colors.primary,
  },
  eventRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingLeft: spacing.lg,
  },
});
