import { WEEKDAYS } from "@/constants";
import { colors, fonts, radius, spacing } from "@/theme";
import type { TendApi } from "@api/tendApi";
import { BackLink } from "@components/back-link";
import { PrimaryButton } from "@components/primary-button";
import { AvailabilitySkeleton } from "@components/skeleton";
import { TimeSelect } from "@components/time-select";
import { type EditableWindow, useAvailabilityWindows } from "@hooks/useAvailabilityWindows";
import { getLocale, t } from "@i18n";
import { weekOrder } from "@tend/domain";
import {
  daysWithInvalidIntervals,
  isIntervalValid,
  saveBarState,
  summarizeDayHours,
} from "@utils/availabilityDays";
import { type LeaveGuard, requestLeave } from "@utils/requestLeave";
import { endTimeForStart } from "@utils/timeOptions";
import { ChevronDown, Plus, Trash2 } from "lucide-react-native";
import { type MutableRefObject, useCallback, useEffect, useState } from "react";
import {
  Alert,
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";

const STACKED_FONT_SCALE = 1.15;

function confirmDiscard(discard: () => void) {
  Alert.alert(
    t("availability.discard.title"),
    t("availability.discard.message"),
    [
      { text: t("availability.discard.keep"), style: "cancel" },
      { text: t("availability.discard.confirm"), style: "destructive", onPress: discard },
    ],
    { cancelable: true },
  );
}
const WEEKDAY_INDEXES = WEEKDAYS.map((_, dayOfWeek) => dayOfWeek);

export function AvailabilityScreen({
  api,
  onBack,
  onSavingChange,
  leaveGuard,
}: {
  api: TendApi;
  onBack?: () => void;
  onSavingChange?: (saving: boolean) => void;
  leaveGuard?: MutableRefObject<LeaveGuard | null>;
}) {
  const {
    addWindow,
    byDay,
    hasChanges,
    isEmpty,
    loadState,
    removeWindow,
    retryLoad,
    saveError,
    saveWindows,
    saving,
    success,
    updateWindow,
  } = useAvailabilityWindows(api);
  const [expandedDay, setExpandedDay] = useState<number | null>(null);
  const invalidDays = daysWithInvalidIntervals([...byDay.values()].flat());
  const saveBar = saveBarState({
    error: saveError,
    hasChanges,
    hasInvalidIntervals: invalidDays.length > 0,
    saving,
    success,
  });
  const orderedDays = weekOrder(WEEKDAY_INDEXES, getLocale());

  const leave = useCallback<LeaveGuard>(
    (proceed) =>
      requestLeave({ dirty: hasChanges, saving, leave: proceed, confirm: confirmDiscard }),
    [hasChanges, saving],
  );

  useEffect(() => {
    if (!leaveGuard) {
      return;
    }
    leaveGuard.current = leave;
    return () => {
      leaveGuard.current = null;
    };
  }, [leave, leaveGuard]);

  useEffect(() => {
    if (!saving && !onBack) {
      return;
    }
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (onBack) {
        leave(onBack);
      }
      return true;
    });
    return () => subscription.remove();
  }, [leave, onBack, saving]);

  useEffect(() => {
    if (!saving) {
      return;
    }
    onSavingChange?.(true);
    return () => onSavingChange?.(false);
  }, [onSavingChange, saving]);

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          {onBack ? (
            <BackLink
              label={t("onboarding.back")}
              disabled={saving}
              onPress={() => leave(onBack)}
            />
          ) : null}
          <Text style={styles.title}>{t("availability.title")}</Text>
          <Text style={styles.subtitle}>{t("availability.subtitle")}</Text>
        </View>

        {loadState === "loading" ? (
          <AvailabilitySkeleton label={t("common.loadingAvailability")} />
        ) : null}

        {loadState === "failed" ? (
          <View accessibilityLiveRegion="polite" style={styles.loadFailed}>
            <Text style={styles.dayName}>{t("errors.availability.load")}</Text>
            <Text style={styles.daySummary}>{t("availability.loadFailed.body")}</Text>
            <PrimaryButton label={t("availability.loadFailed.retry")} onPress={retryLoad} />
          </View>
        ) : null}

        {loadState === "ready" && isEmpty ? (
          <Text style={styles.emptyText}>{t("availability.empty.title")}</Text>
        ) : null}

        {loadState === "ready"
          ? orderedDays.map((dayOfWeek) => (
              <DayCard
                key={dayOfWeek}
                label={t(WEEKDAYS[dayOfWeek])}
                windows={byDay.get(dayOfWeek) ?? []}
                expanded={expandedDay === dayOfWeek}
                disabled={saving}
                onToggle={() =>
                  setExpandedDay((current) => (current === dayOfWeek ? null : dayOfWeek))
                }
                onAdd={() => addWindow(dayOfWeek)}
                onRemove={removeWindow}
                onUpdate={updateWindow}
              />
            ))
          : null}
      </ScrollView>

      {loadState === "ready" && saveBar.visible ? (
        <View style={styles.saveBar}>
          {saveBar.message ? (
            <Text
              accessibilityLiveRegion="polite"
              accessibilityRole={saveBar.message === "saved" ? undefined : "alert"}
              style={[
                styles.saveMessage,
                saveBar.message === "saved" ? styles.savedMessage : styles.errorText,
              ]}
            >
              {saveBar.message === "invalid"
                ? t("availability.fixBeforeSaving", {
                    days: orderedDays
                      .filter((day) => invalidDays.includes(day))
                      .map((day) => t(WEEKDAYS[day]))
                      .join(", "),
                  })
                : saveBar.message === "error"
                  ? saveError
                  : t("availability.saved")}
            </Text>
          ) : null}
          {saveBar.showAction ? (
            <PrimaryButton
              label={saving ? t("availability.saving") : t("availability.save")}
              disabled={!saveBar.canSave}
              onPress={saveWindows}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function DayCard({
  label,
  windows,
  expanded,
  disabled,
  onToggle,
  onAdd,
  onRemove,
  onUpdate,
}: {
  label: string;
  windows: EditableWindow[];
  expanded: boolean;
  disabled: boolean;
  onToggle: () => void;
  onAdd: () => void;
  onRemove: (key: string) => void;
  onUpdate: (key: string, patch: Partial<EditableWindow>) => void;
}) {
  const summary = summarizeDayHours(windows) || t("availability.noWindows");
  const invalid = !windows.every(isIntervalValid);

  return (
    <View style={styles.dayCard}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${summary}`}
        accessibilityState={{ expanded }}
        style={styles.dayHeader}
        onPress={onToggle}
      >
        <View style={styles.dayHeaderText}>
          <Text style={styles.dayName}>{label}</Text>
          <Text style={[styles.daySummary, invalid ? styles.errorText : null]}>{summary}</Text>
        </View>
        <View style={expanded ? styles.chevronOpen : null}>
          <ChevronDown size={20} color={colors.textMuted} />
        </View>
      </TouchableOpacity>

      {expanded ? (
        <View style={styles.dayBody}>
          {windows.map((window) => (
            <IntervalEditor
              key={window.key}
              day={label}
              window={window}
              disabled={disabled}
              onRemove={() => onRemove(window.key)}
              onUpdate={(patch) => onUpdate(window.key, patch)}
            />
          ))}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`${t("availability.addWindow")}, ${label}`}
            disabled={disabled}
            style={[styles.addButton, disabled ? styles.disabled : null]}
            onPress={onAdd}
          >
            <Plus size={16} color={colors.primary} />
            <Text style={styles.addButtonText}>{t("availability.addWindow")}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

function IntervalEditor({
  day,
  window,
  disabled,
  onRemove,
  onUpdate,
}: {
  day: string;
  window: EditableWindow;
  disabled: boolean;
  onRemove: () => void;
  onUpdate: (patch: Partial<EditableWindow>) => void;
}) {
  const stacked = useWindowDimensions().fontScale > STACKED_FONT_SCALE;

  const start = (
    <TimeSelect
      value={window.startTime}
      day={day}
      endpoint={t("availability.startTime")}
      disabled={disabled}
      onChange={(startTime) =>
        onUpdate({ startTime, endTime: endTimeForStart(startTime, window.endTime) })
      }
    />
  );
  const end = (
    <TimeSelect
      value={window.endTime}
      afterTime={window.startTime}
      day={day}
      endpoint={t("availability.endTime")}
      disabled={disabled}
      onChange={(endTime) => onUpdate({ endTime })}
    />
  );
  const remove = (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={t("availability.removeWindow")}
      disabled={disabled}
      style={[styles.removeButton, disabled ? styles.disabled : null]}
      onPress={onRemove}
    >
      <Trash2 size={18} color={colors.textMuted} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.interval}>
      {stacked ? (
        <>
          <Text style={styles.fieldLabel}>{t("availability.startTime")}</Text>
          <View style={styles.intervalRow}>
            {start}
            <View style={styles.removeSpacer} />
          </View>
          <Text style={styles.fieldLabel}>{t("availability.endTime")}</Text>
          <View style={styles.intervalRow}>
            {end}
            {remove}
          </View>
        </>
      ) : (
        <View style={styles.intervalRow}>
          {start}
          <Text style={styles.toText}>{t("common.to")}</Text>
          {end}
          {remove}
        </View>
      )}
      {isIntervalValid(window) ? null : (
        <Text accessibilityLiveRegion="polite" style={[styles.intervalError, styles.errorText]}>
          {t("availability.invalidInterval")}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  header: {
    marginBottom: spacing.xl,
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
  dayCard: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  dayHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  dayHeaderText: {
    flex: 1,
  },
  dayName: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 26,
  },
  daySummary: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  chevronOpen: {
    transform: [{ rotate: "180deg" }],
  },
  dayBody: {
    gap: spacing.lg,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
  },
  interval: {
    gap: spacing.xs,
  },
  intervalRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  fieldLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
  },
  toText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
  },
  removeButton: {
    alignItems: "center",
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  removeSpacer: {
    width: 48,
  },
  intervalError: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  errorText: {
    color: colors.error,
  },
  disabled: {
    opacity: 0.55,
  },
  loadFailed: {
    gap: spacing.md,
  },
  emptyText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  addButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.primaryMuted,
    borderRadius: radius.md,
    flexDirection: "row",
    gap: spacing.xs,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  addButtonText: {
    color: colors.primary,
    fontFamily: fonts.bodySemibold,
    fontSize: 13,
  },
  saveBar: {
    backgroundColor: colors.card,
    borderTopColor: colors.borderSubtle,
    borderTopWidth: 1,
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  saveMessage: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  savedMessage: {
    color: colors.primary,
  },
});
