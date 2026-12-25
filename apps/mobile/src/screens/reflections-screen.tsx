import { todayDateInputValue } from "@/constants";
import { colors, dewSoft, fonts, radius, spacing } from "@/theme";
import type { ReflectionResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import { DatePickerField } from "@components/date-picker-field";
import { SteadyText } from "@components/steady-text";
import { useKeyboardInset } from "@hooks/useKeyboardInset";
import { useReducedMotion } from "@hooks/useReducedMotion";
import { useReflectionMotion } from "@hooks/useReflectionMotion";
import { t } from "@i18n";
import { REFLECTION_BODY_MAX_LENGTH, notebookDates, shiftCalendarDate } from "@tend/domain";
import { formatDisplayDate } from "@utils/dates";
import { createDraftSaver } from "@utils/draftSaver";
import { getErrorMessage } from "@utils/networkError";
import { paperLineCount, paperMetrics, paperRuleOffset } from "@utils/paperLines";
import { createPageGuard, planDateJump } from "@utils/reflectionPaging";
import { replaceReflectionEntry } from "@utils/reflections";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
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
  const keyboard = useKeyboardInset();
  const writing = keyboard.keyboardVisible;
  const [headerHeight, setHeaderHeight] = useState(0);
  const [errorHeight, setErrorHeight] = useState(0);
  const [entries, setEntries] = useState<ReflectionResponse[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [selectedDate, setSelectedDate] = useState(today);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const [jumpedDates, setJumpedDates] = useState<string[]>([]);
  const [pagerKey, setPagerKey] = useState(0);
  const pageGuard = useRef(createPageGuard()).current;
  const reduceMotion = useReducedMotion();

  const bodies = useMemo(() => {
    const map = new Map<string, string>();
    for (const entry of entries) {
      map.set(entry.entryDate, drafts[entry.entryDate] ?? entry.body);
    }
    for (const [date, body] of Object.entries(drafts)) {
      map.set(date, body);
    }
    return map;
  }, [drafts, entries]);

  const writtenDates = useMemo(
    () => [...bodies.entries()].filter(([, body]) => body.trim().length > 0).map(([date]) => date),
    [bodies],
  );

  const pages = useMemo(
    () => notebookDates({ today, entryDates: [...writtenDates, ...jumpedDates], selectedDate }),
    [writtenDates, jumpedDates, selectedDate, today],
  );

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

  const persistLeaf = useCallback(
    async (entryDate: string, body: string) => {
      setSaveState("saving");
      try {
        const payload = await api.saveReflection(entryDate, body);
        setEntries((current) => replaceReflectionEntry(current, payload.entry, entryDate));
        setError(null);
        setSaveState("saved");
      } catch (saveError) {
        setError(getErrorMessage(saveError, t("errors.reflections.save")));
        setSaveState("idle");
      }
    },
    [api],
  );

  const draftSaver = useMemo(
    () => createDraftSaver((date, body) => void persistLeaf(date, body), 600),
    [persistLeaf],
  );

  useEffect(() => () => draftSaver.flush(), [draftSaver]);

  function handleBodyChange(entryDate: string, body: string) {
    if (body.length > REFLECTION_BODY_MAX_LENGTH) {
      return;
    }
    setDrafts((current) => ({ ...current, [entryDate]: body }));
    setSaveState("idle");
    draftSaver.schedule(entryDate, body);
  }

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

  const selectedIndex = Math.max(0, pages.indexOf(selectedDate));
  const errorSpace = error ? errorHeight : 0;
  const pageTop = (writing ? spacing.sm : headerHeight) + errorSpace;
  const motion = useReflectionMotion({ pageTop, writing, reduceMotion });

  function jumpToDate(nextDate: string) {
    if (nextDate === selectedDate) {
      return;
    }
    // Visited days stay in the notebook, so the pager is only rebuilt by a jump, not a swipe.
    const nextJumped = [...jumpedDates, selectedDate, nextDate];
    const jump = planDateJump({
      pages,
      nextPages: notebookDates({
        today,
        entryDates: [...writtenDates, ...nextJumped],
        selectedDate: nextDate,
      }),
      fromDate: selectedDate,
      toDate: nextDate,
      reduceMotion,
    });
    setJumpedDates(nextJumped);
    setSelectedDate(nextDate);
    if (!loading) {
      pageGuard.expect(jump.index);
    }
    if (jump.fade) {
      motion.fadeInPage();
    } else {
      motion.showPage();
    }
    if (jump.remount) {
      // Rebuilding opens the pager on the target; inserting a page would leave it on another day.
      setPagerKey((key) => key + 1);
    } else if (jump.slide) {
      pagerRef.current?.setPage(jump.index);
    } else {
      pagerRef.current?.setPageWithoutAnimation(jump.index);
    }
  }

  const saveStatus =
    saveState === "saving"
      ? t("reflections.saving")
      : saveState === "saved"
        ? t("reflections.saved")
        : " ";

  return (
    <View ref={keyboard.ref} collapsable={false} onLayout={keyboard.onLayout} style={styles.screen}>
      {loading ? (
        <View style={[styles.loading, { paddingTop: headerHeight + errorSpace + spacing.xxxl }]}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.subtitle}>{t("common.loadingReflections")}</Text>
        </View>
      ) : (
        // Resizing the pager takes focus from the note, so only the space inside a page changes.
        <Animated.View style={[styles.pager, motion.pageStyle]}>
          <PagerView
            key={pagerKey}
            ref={pagerRef}
            style={styles.pager}
            orientation="vertical"
            scrollEnabled={!writing}
            initialPage={selectedIndex}
            onPageScrollStateChanged={(event) => {
              if (event.nativeEvent.pageScrollState === "dragging") {
                pageGuard.release();
              }
            }}
            onPageSelected={(event) => {
              const nextDate = pages[event.nativeEvent.position];
              if (nextDate && pageGuard.accepts(event.nativeEvent.position)) {
                setSelectedDate(nextDate);
              }
            }}
          >
            {pages.map((item) => {
              const body = bodies.get(item) ?? "";
              return (
                <View
                  key={item}
                  collapsable={false}
                  style={[
                    styles.page,
                    { paddingTop: pageTop },
                    writing ? { paddingBottom: keyboard.inset + spacing.sm } : null,
                  ]}
                >
                  <PaperLeaf
                    dateLabel={labelFor(item)}
                    saveStatus={writing && item === selectedDate ? saveStatus : null}
                    compact={writing}
                    body={body}
                    onChange={(next) => handleBodyChange(item, next)}
                  />
                </View>
              );
            })}
          </PagerView>
        </Animated.View>
      )}

      <View style={styles.headerLayer}>
        {writing ? null : (
          <Animated.View
            style={[styles.header, motion.headerStyle]}
            onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}
          >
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
              {saveStatus}
            </Text>
          </Animated.View>
        )}
        {error ? (
          <Text
            style={styles.error}
            onLayout={(event) => setErrorHeight(event.nativeEvent.layout.height)}
          >
            {error}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function characterCount(count: number) {
  return t("reflections.characterCount", { count, max: REFLECTION_BODY_MAX_LENGTH });
}

function PaperLeaf({
  dateLabel,
  saveStatus,
  compact,
  body,
  onChange,
}: {
  dateLabel: string;
  saveStatus: string | null;
  compact: boolean;
  body: string;
  onChange: (body: string) => void;
}) {
  const [viewportHeight, setViewportHeight] = useState(0);
  const { fontScale } = useWindowDimensions();
  const { fontSize, lineHeight } = paperMetrics(fontScale);
  const [contentHeight, setContentHeight] = useState(lineHeight);
  const scrollY = useRef(new Animated.Value(0)).current;
  const lineShift = useMemo(() => Animated.multiply(scrollY, -1), [scrollY]);
  const lineCount = paperLineCount(contentHeight, viewportHeight, fontScale);
  const lines = Array.from({ length: lineCount }, (_, index) => index);

  return (
    <View style={styles.leaf}>
      <View pointerEvents="none" style={styles.leafTexture} />
      <View style={[styles.leafHeader, compact ? styles.leafHeaderCompact : null]}>
        <Text style={styles.leafDate}>{dateLabel}</Text>
        {saveStatus ? (
          <SteadyText
            live
            text={saveStatus}
            widest={[t("reflections.saving"), t("reflections.saved")]}
            style={styles.leafCount}
          />
        ) : null}
        <SteadyText
          text={characterCount(body.length)}
          widest={[characterCount(REFLECTION_BODY_MAX_LENGTH)]}
          style={styles.leafCount}
        />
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
            { height: lineCount * lineHeight, transform: [{ translateY: lineShift }] },
          ]}
        >
          {lines.map((line) => (
            <View
              key={line}
              style={[styles.ruledLine, { top: paperRuleOffset(line, fontScale) }]}
            />
          ))}
        </Animated.View>
        <TextInput
          value={body}
          onChangeText={onChange}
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
          allowFontScaling={false}
          style={[styles.leafInput, { fontSize, lineHeight }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    overflow: "hidden",
  },
  headerLayer: {
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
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
    paddingHorizontal: spacing.lg,
  },
  loading: {
    alignItems: "center",
    gap: spacing.md,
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
    overflow: "hidden",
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
    flexWrap: "wrap",
    alignItems: "baseline",
    columnGap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    paddingTop: spacing.lg,
  },
  leafHeaderCompact: {
    paddingBottom: spacing.xs,
    paddingTop: spacing.sm,
  },
  leafDate: {
    flexGrow: 1,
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
    includeFontPadding: false,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: 0,
  },
});
