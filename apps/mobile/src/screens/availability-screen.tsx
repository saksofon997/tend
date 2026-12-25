import { WEEKDAYS } from "@/constants";
import { colors, fonts, radius, spacing } from "@/theme";
import type { TendApi } from "@api/tendApi";
import { AlertBox } from "@components/alert-box";
import { BackLink } from "@components/back-link";
import { IconButton } from "@components/icon-button";
import { PrimaryButton } from "@components/primary-button";
import { SecondaryButton } from "@components/secondary-button";
import { AvailabilitySkeleton } from "@components/skeleton";
import { TimeSelect } from "@components/time-select";
import { type EditableWindow, useAvailabilityWindows } from "@hooks/useAvailabilityWindows";
import { t } from "@i18n";
import { parseTimeToMinutes } from "@tend/domain";
import { timeOptionsAfter } from "@utils/timeOptions";
import { Plus, Trash2 } from "lucide-react-native";
import { useEffect } from "react";
import { BackHandler, StyleSheet, Text, View, useWindowDimensions } from "react-native";

// Below this text-relative width, two time fields side by side break "18:00" across lines.
const SINGLE_ROW_MIN_WIDTH = 340;

export function AvailabilityScreen({
  api,
  onBack,
  onSavingChange,
}: {
  api: TendApi;
  onBack: () => void;
  onSavingChange: (saving: boolean) => void;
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

  useEffect(() => {
    if (!saving) {
      return;
    }
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => true);
    onSavingChange(true);
    return () => {
      subscription.remove();
      onSavingChange(false);
    };
  }, [onSavingChange, saving]);

  return (
    <>
      <View style={styles.header}>
        <BackLink label={t("onboarding.back")} disabled={saving} onPress={onBack} />
        <Text style={styles.title}>{t("availability.title")}</Text>
        <Text style={styles.subtitle}>{t("availability.subtitle")}</Text>
      </View>

      {loadState === "loading" ? (
        <AvailabilitySkeleton label={t("common.loadingAvailability")} />
      ) : null}

      {loadState === "failed" ? (
        <View accessibilityLiveRegion="polite" style={styles.card}>
          <Text style={styles.cardTitle}>{t("errors.availability.load")}</Text>
          <Text style={styles.metaText}>{t("availability.loadFailed.body")}</Text>
          <PrimaryButton label={t("availability.loadFailed.retry")} onPress={retryLoad} />
        </View>
      ) : null}

      {loadState === "ready" ? (
        <>
          {isEmpty ? <Text style={styles.emptyText}>{t("availability.empty.title")}</Text> : null}

          {WEEKDAYS.map((labelKey, dayOfWeek) => {
            const label = t(labelKey);
            const dayWindows = byDay.get(dayOfWeek) ?? [];

            return (
              <View key={labelKey} style={styles.card}>
                <View style={styles.dayHeader}>
                  <Text style={styles.cardTitle}>{label}</Text>
                  <SecondaryButton
                    Icon={Plus}
                    label={t("availability.addWindow")}
                    accessibilityLabel={`${t("availability.addWindow")}, ${label}`}
                    disabled={saving}
                    onPress={() => addWindow(dayOfWeek)}
                  />
                </View>

                {dayWindows.length === 0 ? (
                  <Text style={styles.metaText}>{t("availability.noWindows")}</Text>
                ) : null}

                {dayWindows.map((window) => (
                  <WindowFields
                    key={window.key}
                    window={window}
                    disabled={saving}
                    onChange={(patch) => updateWindow(window.key, patch)}
                    onRemove={() => removeWindow(window.key)}
                  />
                ))}
              </View>
            );
          })}

          {saveError ? <AlertBox message={saveError} tone="error" /> : null}
          {success ? <AlertBox message={t("availability.saved")} tone="info" /> : null}

          <PrimaryButton
            label={saving ? t("availability.saving") : t("availability.save")}
            disabled={!hasChanges || saving}
            onPress={saveWindows}
          />
        </>
      ) : null}
    </>
  );
}

function WindowFields({
  window,
  disabled,
  onChange,
  onRemove,
}: {
  window: EditableWindow;
  disabled: boolean;
  onChange: (patch: Partial<EditableWindow>) => void;
  onRemove: () => void;
}) {
  const { fontScale, width } = useWindowDimensions();
  const stacked = width / fontScale < SINGLE_ROW_MIN_WIDTH;

  const startField = (
    <TimeSelect
      value={window.startTime}
      disabled={disabled}
      accessibilityLabel={t("availability.startTime")}
      onChange={(startTime) => {
        const endTime =
          parseTimeToMinutes(window.endTime) <= parseTimeToMinutes(startTime)
            ? (timeOptionsAfter(startTime)[0] ?? window.endTime)
            : window.endTime;

        onChange({ startTime, endTime });
      }}
    />
  );
  const endFields = (
    <>
      <Text style={styles.toText}>{t("common.to")}</Text>
      <TimeSelect
        value={window.endTime}
        afterTime={window.startTime}
        disabled={disabled}
        accessibilityLabel={t("availability.endTime")}
        onChange={(endTime) => onChange({ endTime })}
      />
      <IconButton label={t("availability.removeWindow")} disabled={disabled} onPress={onRemove}>
        <Trash2 size={18} color={colors.textMuted} />
      </IconButton>
    </>
  );

  if (stacked) {
    return (
      <View style={styles.stackedWindow}>
        <View style={styles.windowRow}>{startField}</View>
        <View style={styles.windowRow}>{endFields}</View>
      </View>
    );
  }

  return (
    <View style={styles.windowRow}>
      {startField}
      {endFields}
    </View>
  );
}

const styles = StyleSheet.create({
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
  emptyText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.lg,
  },
  cardTitle: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 26,
  },
  metaText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  dayHeader: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
  stackedWindow: {
    gap: spacing.sm,
  },
  windowRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  toText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
  },
});
