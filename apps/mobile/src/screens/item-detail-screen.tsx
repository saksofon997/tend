import { WEEKDAYS, todayDateInputValue } from "@/constants";
import { colors, fonts, radius, spacing, thoughtRadius } from "@/theme";
import type { ItemDetailResponse, ItemResponse, TendEventResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import { PrimaryButton } from "@components/primary-button";
import { lifeAreaLabel, t } from "@i18n";
import { calendarDateString, serbianDayForms, shiftYearMonth } from "@tend/domain";
import { dateLocale, formatDateInSentence, formatDisplayDate } from "@utils/dates";
import { getErrorMessage } from "@utils/networkError";
import { formatRelativeFromDays } from "@utils/relativeTime";
import { formatRhythm } from "@utils/rhythm";
import { ChevronLeft, ChevronRight, Clock3, Leaf, Repeat } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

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
  const [tending, setTending] = useState(false);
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

  async function markTended() {
    setTending(true);
    setError(null);
    try {
      await api.tendItem(currentItem.id);
      await loadDetail();
      await onChanged();
    } catch (tendError) {
      setError(getErrorMessage(tendError, t("errors.item.mark")));
    } finally {
      setTending(false);
    }
  }

  const firstWeekday = new Date(visibleMonth.year, visibleMonth.month - 1, 1).getDay();
  const dayCount = daysInMonth(visibleMonth.year, visibleMonth.month);
  const cells = [
    ...Array.from({ length: firstWeekday }, (_, index) => ({ key: `empty-${index}`, day: null })),
    ...Array.from({ length: dayCount }, (_, index) => {
      const day = index + 1;
      const date = `${visibleMonth.year}-${String(visibleMonth.month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      return { key: date, day, date };
    }),
  ];

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable accessibilityRole="button" onPress={onClose} style={styles.backButton}>
          <Text style={styles.backText}>{t("onboarding.back")}</Text>
        </Pressable>
        <Text style={styles.title}>{currentItem.name}</Text>
        <Text style={styles.subtitle}>{t("items.detail.subtitle")}</Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? <ActivityIndicator color={colors.primary} /> : null}

        <View
          style={[
            styles.card,
            currentItem.type === "must" && currentItem.status === "needs_attention"
              ? styles.mustAttentionCard
              : null,
          ]}
        >
          <View style={styles.metaRow}>
            <Text style={styles.badge}>
              {currentItem.type === "must" ? t("type.must") : t("type.want")}
            </Text>
            <Text style={styles.badge}>{statusLabel(currentItem.status)}</Text>
          </View>
          <View style={styles.metaLine}>
            <Repeat size={14} color={colors.textMuted} />
            <Text style={styles.metaText}>{formatRhythm(currentItem.rhythmDays)}</Text>
          </View>
          <View style={styles.metaLine}>
            <Clock3 size={14} color={colors.textMuted} />
            <Text style={styles.metaText}>
              {formatRelativeFromDays(currentItem.daysSinceLastTended)}
            </Text>
          </View>
          {currentItem.lifeArea ? (
            <View style={styles.metaLine}>
              <Leaf size={14} color={colors.textMuted} />
              <Text style={styles.metaText}>{lifeAreaLabel(currentItem.lifeArea)}</Text>
            </View>
          ) : null}
          <PrimaryButton
            label={tending ? t("items.markTendedUpdating") : t("items.markTended")}
            onPress={() => void markTended()}
            disabled={tending}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => onEdit(currentItem)}
            style={styles.editButton}
          >
            <Text style={styles.editText}>{t("items.detail.editAction")}</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>{t("items.detail.calendar.title")}</Text>
        <Text style={styles.sectionBody}>{t("items.detail.calendar.description")}</Text>
        <View style={styles.card}>
          {regularity ? (
            <View style={styles.stats}>
              <Text style={styles.metaText}>{thisMonthCopy(regularity.tendedDaysThisMonth)}</Text>
              {regularity.typicalGapDays === 1 ? (
                <Text style={styles.metaText}>{t("items.detail.regularity.typicalGapOne")}</Text>
              ) : regularity.typicalGapDays !== null ? (
                <Text style={styles.metaText}>
                  {t("items.detail.regularity.typicalGap", {
                    days: regularity.typicalGapDays,
                    ...serbianDayForms(regularity.typicalGapDays),
                  })}
                </Text>
              ) : null}
              {regularity.tendedDayCount === 1 ? (
                <Text style={styles.metaText}>{t("items.detail.regularity.daysTendedOne")}</Text>
              ) : regularity.tendedDayCount > 1 ? (
                <Text style={styles.metaText}>
                  {t("items.detail.regularity.daysTended", {
                    count: regularity.tendedDayCount,
                    ...serbianDayForms(regularity.tendedDayCount),
                  })}
                </Text>
              ) : null}
            </View>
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
            {WEEKDAYS.map((key) => (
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
          <Text style={styles.metaText}>
            {tendedDates.has(selectedDate)
              ? t("items.detail.calendar.selectedTended", {
                  date: formatDateInSentence(selectedDate),
                })
              : t("items.detail.calendar.selectedEmpty", {
                  date: formatDateInSentence(selectedDate),
                })}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>{t("items.detail.recentEvents.title")}</Text>
        {events.length === 0 ? (
          <Text style={styles.sectionBody}>{t("items.detail.noEvents")}</Text>
        ) : (
          events.map((event) => <EventRow key={event.id} event={event} timeZone={timeZone} />)
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function EventRow({ event, timeZone }: { event: TendEventResponse; timeZone: string }) {
  return (
    <View style={styles.eventRow}>
      <Text style={styles.metaText}>
        {t("activity.tendedOn")}{" "}
        {formatDisplayDate(calendarDateString(new Date(event.tendedAt), timeZone))}
      </Text>
    </View>
  );
}

function statusLabel(status: ItemResponse["status"]) {
  if (status === "fresh") {
    return t("status.fresh");
  }
  if (status === "getting_stale") {
    return t("status.gettingStale");
  }
  return t("status.needsAttention");
}

function thisMonthCopy(count: number) {
  if (count === 0) {
    return t("items.detail.regularity.thisMonthNone");
  }
  if (count === 1) {
    return t("items.detail.regularity.thisMonthOne");
  }
  return t("items.detail.regularity.thisMonth", { count, ...serbianDayForms(count) });
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.bg,
    flex: 1,
  },
  content: {
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  backButton: {
    alignSelf: "flex-start",
    minHeight: 44,
    justifyContent: "center",
  },
  backText: {
    color: colors.primary,
    fontFamily: fonts.bodyMedium,
    fontSize: 16,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 34,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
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
    borderLeftColor: colors.mustBorder,
    borderLeftWidth: 4,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  badge: {
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
  },
  metaLine: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  metaText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  editButton: {
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  editText: {
    color: colors.primary,
    fontFamily: fonts.bodyMedium,
    fontSize: 16,
  },
  sectionTitle: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 22,
    marginTop: spacing.sm,
  },
  sectionBody: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  stats: {
    gap: spacing.xs,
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
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
  },
});
