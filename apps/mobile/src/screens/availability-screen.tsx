import { WEEKDAYS } from "@/constants";
import { colors, fonts, radius, spacing } from "@/theme";
import type { TendApi } from "@api/tendApi";
import { BackLink } from "@components/back-link";
import { PrimaryButton } from "@components/primary-button";
import { AvailabilitySkeleton } from "@components/skeleton";
import { TimeSelect } from "@components/time-select";
import { type EditableWindow, useAvailabilityWindows } from "@hooks/useAvailabilityWindows";
import { getLocale, t } from "@i18n";
import { parseTimeToMinutes, weekOrder } from "@tend/domain";
import {
  daysWithInvalidIntervals,
  isIntervalValid,
  saveBarState,
  summarizeDayHours,
} from "@utils/availabilityDays";
import { timeOptionsAfter } from "@utils/timeOptions";
import { ChevronDown, Plus, Trash2 } from "lucide-react-native";
import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";

const STACKED_FONT_SCALE = 1.15;
const WEEKDAY_INDEXES = WEEKDAYS.map((_, dayOfWeek) => dayOfWeek);

export function AvailabilityScreen({ api, onBack }: { api: TendApi; onBack?: () => void }) {
  const {
    addWindow,
    byDay,
    error,
    hasChanges,
    loading,
    removeWindow,
    saveWindows,
    saving,
    success,
    updateWindow,
  } = useAvailabilityWindows(api);
  const [expandedDay, setExpandedDay] = useState<number | null>(null);
  const invalidDays = daysWithInvalidIntervals([...byDay.values()].flat());
  const saveBar = saveBarState({
    error,
    hasChanges,
    hasInvalidIntervals: invalidDays.length > 0,
    saving,
    success,
  });
  const orderedDays = weekOrder(WEEKDAY_INDEXES, getLocale());

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          {onBack ? <BackLink label={t("onboarding.back")} onPress={onBack} /> : null}
          <Text style={styles.title}>{t("availability.title")}</Text>
          <Text style={styles.subtitle}>{t("availability.subtitle")}</Text>
        </View>

        {loading ? (
          <AvailabilitySkeleton label={t("common.loadingAvailability")} />
        ) : (
          orderedDays.map((dayOfWeek) => (
            <DayCard
              key={dayOfWeek}
              label={t(WEEKDAYS[dayOfWeek])}
              windows={byDay.get(dayOfWeek) ?? []}
              expanded={expandedDay === dayOfWeek}
              onToggle={() =>
                setExpandedDay((current) => (current === dayOfWeek ? null : dayOfWeek))
              }
              onAdd={() => addWindow(dayOfWeek)}
              onRemove={removeWindow}
              onUpdate={updateWindow}
            />
          ))
        )}
      </ScrollView>

      {!loading && saveBar.visible ? (
        <View style={styles.saveBar}>
          {saveBar.message ? (
            <Text
              accessibilityLiveRegion="polite"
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
                  ? error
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
  onToggle,
  onAdd,
  onRemove,
  onUpdate,
}: {
  label: string;
  windows: EditableWindow[];
  expanded: boolean;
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
              window={window}
              onRemove={() => onRemove(window.key)}
              onUpdate={(patch) => onUpdate(window.key, patch)}
            />
          ))}
          <TouchableOpacity accessibilityRole="button" style={styles.addButton} onPress={onAdd}>
            <Plus size={16} color={colors.primary} />
            <Text style={styles.addButtonText}>{t("availability.addWindow")}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

function IntervalEditor({
  window,
  onRemove,
  onUpdate,
}: {
  window: EditableWindow;
  onRemove: () => void;
  onUpdate: (patch: Partial<EditableWindow>) => void;
}) {
  const stacked = useWindowDimensions().fontScale > STACKED_FONT_SCALE;

  const start = (
    <TimeSelect
      value={window.startTime}
      accessibilityLabel={t("availability.startTime")}
      onChange={(startTime) => {
        const endTime =
          parseTimeToMinutes(window.endTime) <= parseTimeToMinutes(startTime)
            ? (timeOptionsAfter(startTime)[0] ?? window.endTime)
            : window.endTime;

        onUpdate({ startTime, endTime });
      }}
    />
  );
  const end = (
    <TimeSelect
      value={window.endTime}
      afterTime={window.startTime}
      accessibilityLabel={t("availability.endTime")}
      onChange={(endTime) => onUpdate({ endTime })}
    />
  );
  const remove = (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={t("availability.removeWindow")}
      style={styles.removeButton}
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
