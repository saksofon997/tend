import { todayDateInputValue } from "@/constants";
import { colors, dewSoft, fonts, radius, spacing } from "@/theme";
import type { ReflectionResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import { DatePickerField } from "@components/date-picker-field";
import { SecondaryButton } from "@components/secondary-button";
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
  const pendingJump = useRef<string | null>(null);
  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [entries, setEntries] = useState<ReflectionResponse[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [selectedDate, setSelectedDate] = useState(today);
  const [loadState, setLoadState] = useState<"loading" | "failed" | "ready">("loading");
  const loadRequest = useRef(0);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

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

  const pages = useMemo(
    () =>
      notebookDates({
        today,
        entryDates: [...bodies.entries()]
          .filter(([, body]) => body.trim().length > 0)
          .map(([date]) => date),
        selectedDate,
      }),
    [bodies, selectedDate, today],
  );

  const selectedIndex = pages.indexOf(selectedDate);
  const notebookReady = loadState === "ready";

  useEffect(() => {
    if (!notebookReady || pendingJump.current !== selectedDate || selectedIndex < 0) {
      return;
    }

    // A date outside the notebook window can add a native pager child during this commit.
    const frame = requestAnimationFrame(() => {
      if (pendingJump.current !== selectedDate) {
        return;
      }
      pendingJump.current = null;
      pagerRef.current?.setPageWithoutAnimation(selectedIndex);
    });
    return () => cancelAnimationFrame(frame);
  }, [notebookReady, selectedDate, selectedIndex]);

  const loadReflections = useCallback(async () => {
    const request = ++loadRequest.current;
    setLoadState("loading");
    try {
      const { entries } = await api.listReflections();
      if (request === loadRequest.current) {
        setEntries(entries);
        setLoadState("ready");
      }
    } catch {
      if (request === loadRequest.current) {
        setLoadState("failed");
      }
    }
  }, [api]);

  useEffect(() => {
    void loadReflections();
    return () => {
      loadRequest.current += 1;
    };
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
      } catch (error) {
        setSaveError(getErrorMessage(error, t("errors.reflections.save")));
        setSaveState("idle");
      }
    },
    [api],
  );

  function handleBodyChange(entryDate: string, body: string) {
    if (loadState !== "ready" || body.length > REFLECTION_BODY_MAX_LENGTH) {
      return;
    }
    setDrafts((current) => ({ ...current, [entryDate]: body }));
    setSaveState("idle");
    clearTimeout(saveTimers.current[entryDate]);
    saveTimers.current[entryDate] = setTimeout(() => {
      void persistLeaf(entryDate, body);
    }, 600);
  }

  function jumpToDate(nextDate: string) {
    if (nextDate !== selectedDate) {
      pendingJump.current = nextDate;
      setSelectedDate(nextDate);
    }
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
        {saveError ? <Text style={styles.error}>{saveError}</Text> : null}
      </View>

      {loadState === "loading" ? (
        <View style={styles.loadFeedback}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.subtitle}>{t("common.loadingReflections")}</Text>
        </View>
      ) : loadState === "failed" ? (
        <View style={styles.loadFeedback}>
          <Text style={styles.loadMessage} accessibilityLiveRegion="polite">
            {t("errors.reflections.load")}
          </Text>
          <SecondaryButton label={t("reflections.retry")} onPress={() => void loadReflections()} />
        </View>
      ) : (
        <PagerView
          ref={pagerRef}
          style={styles.pager}
          orientation="vertical"
          initialPage={Math.max(0, selectedIndex)}
          onPageSelected={(event) => {
            const nextDate = pages[event.nativeEvent.position];
            if (!pendingJump.current && nextDate) {
              setSelectedDate(nextDate);
            }
          }}
        >
          {pages.map((item) => {
            const body = bodies.get(item) ?? "";
            return (
              <View key={item} collapsable={false} style={styles.page}>
                <PaperLeaf
                  dateLabel={labelFor(item)}
                  body={body}
                  onChange={(next) => handleBodyChange(item, next)}
                />
              </View>
            );
          })}
        </PagerView>
      )}
    </View>
  );
}

function PaperLeaf({
  dateLabel,
  body,
  onChange,
}: {
  dateLabel: string;
  body: string;
  onChange: (body: string) => void;
}) {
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
  loadFeedback: {
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxxl,
  },
  loadMessage: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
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
