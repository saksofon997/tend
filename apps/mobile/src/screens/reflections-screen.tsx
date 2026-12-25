import { todayDateInputValue } from "@/constants";
import { colors, dewSoft, fonts, radius, spacing } from "@/theme";
import type { ReflectionResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import { DatePickerField } from "@components/date-picker-field";
import { t } from "@i18n";
import { REFLECTION_BODY_MAX_LENGTH, notebookDates, shiftCalendarDate } from "@tend/domain";
import { formatDisplayDate } from "@utils/dates";
import { getErrorMessage } from "@utils/networkError";
import {
  PAPER_FONT_SIZE,
  PAPER_LINE_HEIGHT,
  paperLineCount,
  paperRuleOffset,
} from "@utils/paperLines";
import { isNearSelectedPage, replaceReflectionEntry } from "@utils/reflections";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import PagerView from "react-native-pager-view";

function dayKind(entryDate: string, today: string): "today" | "yesterday" | "other" {
  if (entryDate === today) {
    return "today";
  }
  if (entryDate === shiftCalendarDate(today, -1)) {
    return "yesterday";
  }
  return "other";
}

export function ReflectionsScreen({ api }: { api: TendApi }) {
  const today = todayDateInputValue();
  const pagerRef = useRef<PagerView>(null);
  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [entries, setEntries] = useState<ReflectionResponse[]>([]);
  const [selectedDate, setSelectedDate] = useState(today);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  // Not state: a keystroke must not rebuild a list with a page for every written day.
  const drafts = useRef<Record<string, string>>({});
  const pagerPosition = useRef<number | null>(null);
  const jumping = useRef(false);

  const savedBodies = useMemo(
    () => new Map(entries.map((entry) => [entry.entryDate, entry.body])),
    [entries],
  );

  const pages = useMemo(() => {
    const bodies = new Map([...savedBodies, ...Object.entries(drafts.current)]);
    return notebookDates({
      today,
      entryDates: [...bodies].filter(([, body]) => body.trim().length > 0).map(([date]) => date),
      selectedDate,
    });
  }, [savedBodies, selectedDate, today]);

  const selectedIndex = pages.indexOf(selectedDate);

  useEffect(() => {
    if (loading) {
      return;
    }
    const index = pages.indexOf(selectedDate);
    const from = pagerPosition.current ?? index;
    pagerPosition.current = from;
    if (!jumping.current && from === index) {
      return;
    }
    // The same commit can add or drop native pages, so move once they are in place.
    const frame = requestAnimationFrame(() => {
      const slide = jumping.current && Math.abs(index - from) === 1;
      jumping.current = false;
      pagerPosition.current = index;
      if (slide) {
        pagerRef.current?.setPage(index);
      } else {
        pagerRef.current?.setPageWithoutAnimation(index);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [loading, pages, selectedDate]);

  const loadReflections = useCallback(async () => {
    setError(null);
    try {
      const body = await api.listReflections();
      setEntries(body.entries);
    } catch (loadError) {
      setError(getErrorMessage(loadError, t("errors.reflections.load")));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadReflections();
  }, [loadReflections]);

  useEffect(() => {
    return () => {
      for (const timer of Object.values(saveTimers.current)) {
        clearTimeout(timer);
      }
    };
  }, []);

  const persistLeaf = useCallback(
    async (entryDate: string, body: string) => {
      setSaveState("saving");
      try {
        const payload = await api.saveReflection(entryDate, body);
        setEntries((current) => replaceReflectionEntry(current, payload.entry, entryDate));
        setSaveState("saved");
      } catch (saveError) {
        setError(getErrorMessage(saveError, t("errors.reflections.save")));
        setSaveState("idle");
      }
    },
    [api],
  );

  const handleBodyChange = useCallback(
    (entryDate: string, body: string) => {
      drafts.current[entryDate] = body;
      setSaveState("idle");
      clearTimeout(saveTimers.current[entryDate]);
      saveTimers.current[entryDate] = setTimeout(() => {
        void persistLeaf(entryDate, body);
      }, 600);
    },
    [persistLeaf],
  );

  function jumpToDate(nextDate: string) {
    if (nextDate !== selectedDate) {
      jumping.current = !loading;
      setSelectedDate(nextDate);
    }
  }

  const pageViews = useMemo(() => {
    function labelFor(date: string) {
      const kind = dayKind(date, today);
      if (kind === "today") {
        return t("reflections.today");
      }
      if (kind === "yesterday") {
        return t("reflections.yesterday");
      }
      return formatDisplayDate(date);
    }

    return pages.map((date, index) => (
      <View key={date} collapsable={false} style={styles.page}>
        {isNearSelectedPage(index, selectedIndex) ? (
          <PaperLeaf
            entryDate={date}
            dateLabel={labelFor(date)}
            initialBody={drafts.current[date] ?? savedBodies.get(date) ?? ""}
            onChange={handleBodyChange}
          />
        ) : null}
      </View>
    ));
  }, [pages, selectedIndex, savedBodies, today, handleBodyChange]);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>{t("reflections.title")}</Text>
        <Text style={styles.subtitle}>{t("reflections.subtitle")}</Text>
        <View style={styles.controls}>
          <View style={styles.dateField}>
            <Text style={styles.dateLabel}>{t("reflections.chooseDate")}</Text>
            <DatePickerField
              value={selectedDate}
              onChange={jumpToDate}
              maxDate={today}
              accessibilityLabel={t("reflections.chooseDate")}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => jumpToDate(today)}
            style={styles.todayButton}
          >
            <Text style={styles.todayButtonText}>{t("reflections.goToToday")}</Text>
          </Pressable>
        </View>
        <Text style={styles.saveStatus} accessibilityLiveRegion="polite">
          {saveState === "saving"
            ? t("reflections.saving")
            : saveState === "saved"
              ? t("reflections.saved")
              : " "}
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.subtitle}>{t("common.loadingReflections")}</Text>
        </View>
      ) : (
        <PagerView
          ref={pagerRef}
          style={styles.pager}
          orientation="vertical"
          initialPage={selectedIndex}
          onPageSelected={(event) => {
            const { position } = event.nativeEvent;
            const nextDate = pages[position];
            if (!jumping.current && nextDate) {
              pagerPosition.current = position;
              setSelectedDate(nextDate);
            }
          }}
        >
          {pageViews}
        </PagerView>
      )}
    </View>
  );
}

function PaperLeaf({
  entryDate,
  dateLabel,
  initialBody,
  onChange,
}: {
  entryDate: string;
  dateLabel: string;
  initialBody: string;
  onChange: (entryDate: string, body: string) => void;
}) {
  const [body, setBody] = useState(initialBody);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(PAPER_LINE_HEIGHT);
  const scrollY = useRef(new Animated.Value(0)).current;
  const lineShift = useMemo(() => Animated.multiply(scrollY, -1), [scrollY]);
  const lineCount = paperLineCount(contentHeight, viewportHeight);
  const lines = Array.from({ length: lineCount }, (_, index) => index);

  return (
    <View style={styles.leaf}>
      <View pointerEvents="none" style={styles.leafTexture} />
      <View style={styles.leafHeader}>
        <Text style={styles.leafDate}>{dateLabel}</Text>
        <Text style={styles.leafCount}>
          {t("reflections.characterCount", {
            count: body.length,
            max: REFLECTION_BODY_MAX_LENGTH,
          })}
        </Text>
      </View>
      <View
        style={styles.leafBody}
        onLayout={(event) => {
          setViewportHeight(event.nativeEvent.layout.height);
        }}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.lineLayer,
            { height: lineCount * PAPER_LINE_HEIGHT, transform: [{ translateY: lineShift }] },
          ]}
        >
          {lines.map((line) => (
            <View key={line} style={[styles.ruledLine, { top: paperRuleOffset(line) }]} />
          ))}
        </Animated.View>
        <TextInput
          value={body}
          onChangeText={(next) => {
            if (next.length <= REFLECTION_BODY_MAX_LENGTH) {
              setBody(next);
              onChange(entryDate, next);
            }
          }}
          onScroll={(event) => {
            scrollY.setValue(event.nativeEvent.contentOffset.y);
          }}
          onContentSizeChange={(event) => {
            setContentHeight(event.nativeEvent.contentSize.height);
          }}
          placeholder={t("reflections.placeholder")}
          placeholderTextColor={colors.textSubtle}
          multiline
          textAlignVertical="top"
          underlineColorAndroid="transparent"
          maxLength={REFLECTION_BODY_MAX_LENGTH}
          style={styles.leafInput}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 38,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    marginTop: spacing.xs,
  },
  controls: {
    flexDirection: "row",
    gap: spacing.sm,
    alignItems: "flex-end",
    marginTop: spacing.md,
  },
  dateField: {
    flex: 1,
  },
  dateLabel: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    marginBottom: spacing.xs,
  },
  todayButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    borderRadius: radius.chip,
    ...dewSoft,
  },
  todayButtonText: {
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
  },
  saveStatus: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    marginTop: spacing.sm,
    minHeight: 16,
  },
  error: {
    color: colors.error,
    fontFamily: fonts.body,
    fontSize: 13,
    marginTop: spacing.xs,
  },
  loading: {
    alignItems: "center",
    gap: spacing.md,
    paddingTop: spacing.xxxl,
  },
  pager: {
    flex: 1,
  },
  page: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  leaf: {
    flex: 1,
    backgroundColor: colors.paper,
    borderColor: colors.border,
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: "hidden",
  },
  leafTexture: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(63, 56, 47, 0.02)",
  },
  leafBody: {
    flex: 1,
  },
  lineLayer: {
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  ruledLine: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    height: 1,
    backgroundColor: colors.paperLine,
  },
  leafHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    paddingTop: spacing.lg,
  },
  leafDate: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 18,
  },
  leafCount: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  leafInput: {
    flex: 1,
    backgroundColor: "transparent",
    color: colors.text,
    fontFamily: fonts.displayRegular,
    fontSize: PAPER_FONT_SIZE,
    includeFontPadding: false,
    lineHeight: PAPER_LINE_HEIGHT,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: 0,
  },
});
