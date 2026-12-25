import { colors, fonts, radius, spacing } from "@/theme";
import type { UserResponse } from "@/types";
import type { TendApi } from "@api/tendApi";
import { AlertBox } from "@components/alert-box";
import { BackLink } from "@components/back-link";
import { FormField, formInputStyles } from "@components/form-field";
import { LanguageSwitch } from "@components/language-switch";
import { PrimaryButton } from "@components/primary-button";
import { ScreenScroll } from "@components/screen-scroll";
import { type SettingsFeedback, SettingsGroup, SettingsRow } from "@components/settings-menu";
import { usePushNotifications } from "@hooks/usePushNotifications";
import { LOCALE_OPTIONS, type Locale, t } from "@i18n";
import { focusAfterContentChange } from "@utils/accessibilityFocus";
import { isDevMode } from "@utils/devMode";
import { getErrorMessage } from "@utils/networkError";
import { deviceTimeZone, markTimezoneChosen } from "@utils/timezone";
import {
  Bell,
  CalendarClock,
  Check,
  ChevronDown,
  Globe,
  Languages,
  LogOut,
} from "lucide-react-native";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  BackHandler,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const TIMEZONE_OPTIONS = [
  "UTC",
  "Europe/Belgrade",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Madrid",
  "Europe/Rome",
  "Europe/Amsterdam",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Toronto",
  "America/Mexico_City",
  "America/Sao_Paulo",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
] as const;

type SettingsPage = "language" | "timezone" | "notifications" | "availability";

interface SettingsScreenProps {
  api: TendApi;
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
  user: UserResponse;
  onSignedOut: () => void;
  renderAvailability: (onBack: () => void) => ReactNode;
}

export function SettingsScreen({
  api,
  locale,
  onLocaleChange,
  user,
  onSignedOut,
  renderAvailability,
}: SettingsScreenProps) {
  const [page, setPage] = useState<SettingsPage | null>(null);
  const rows = useRef<Partial<Record<SettingsPage, View | null>>>({});
  const originRow = useRef<SettingsPage | null>(null);
  const menuOffset = useRef(0);
  const [apiBaseUrl, setApiBaseUrl] = useState(api.baseUrl);
  const [saved, setSaved] = useState(false);
  const [timezone, setTimezone] = useState<string | null>(null);
  const [timezoneDraft, setTimezoneDraft] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [timezoneFeedback, setTimezoneFeedback] = useState<SettingsFeedback | null>(null);
  const [timezoneSaving, setTimezoneSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<SettingsFeedback | null>(null);
  const { clearStatusMessage, disable, loaded, pushToken, register, registering, statusMessage } =
    usePushNotifications(api);

  useEffect(() => {
    let mounted = true;

    async function loadSettings() {
      try {
        const response = await api.getSettings();
        if (mounted) {
          setTimezone((current) => current ?? response.settings.timezone);
        }
      } catch {
        if (mounted) {
          setLoadFailed(true);
        }
      }
    }

    loadSettings();
    return () => {
      mounted = false;
    };
  }, [api]);

  // Clears feedback already read on the page. A result that lands after leaving
  // still shows, under its row in the menu.
  const closePage = useCallback(() => {
    setTimezoneDraft(null);
    setTimezoneFeedback(null);
    setResetFeedback(null);
    clearStatusMessage();
    setPage(null);
  }, [clearStatusMessage]);

  useEffect(() => {
    if (page) {
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        closePage();
        return true;
      });
      return () => subscription.remove();
    }

    const origin = originRow.current;
    if (origin) {
      return focusAfterContentChange(() => rows.current[origin]);
    }
  }, [closePage, page]);

  function openPage(nextPage: SettingsPage) {
    originRow.current = nextPage;
    setPage(nextPage);
  }

  async function saveSettings() {
    await api.setBaseUrl(apiBaseUrl.trim());
    setSaved(true);
  }

  const selectedTimezone = timezoneDraft ?? timezone ?? deviceTimeZone();

  async function saveTimezone() {
    setTimezoneSaving(true);
    setTimezoneFeedback(null);

    try {
      const response = await api.saveSettings({ timezone: selectedTimezone.trim() });
      setTimezone(response.settings.timezone);
      setTimezoneDraft(null);
      setLoadFailed(false);
      await markTimezoneChosen();
      setTimezoneFeedback({ message: t("settings.timezone.saved"), tone: "info" });
    } catch (saveError) {
      setTimezoneFeedback({
        message: getErrorMessage(saveError, t("errors.settings.save")),
        tone: "error",
      });
    } finally {
      setTimezoneSaving(false);
    }
  }

  function confirmReset() {
    Alert.alert(t("settings.reset.confirmTitle"), t("settings.reset.confirmMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("settings.reset.confirm"),
        style: "destructive",
        onPress: () => {
          void resetTend();
        },
      },
    ]);
  }

  async function resetTend() {
    setResetting(true);
    setResetFeedback(null);

    try {
      await api.resetTend();
      setResetFeedback({ message: t("settings.reset.done"), tone: "info" });
    } catch (error) {
      setResetFeedback({
        message: getErrorMessage(error, t("settings.reset.error")),
        tone: "error",
      });
    } finally {
      setResetting(false);
    }
  }

  async function signOut() {
    await api.logout();
    onSignedOut();
  }

  const loadFeedback: SettingsFeedback | null = loadFailed
    ? { message: t("errors.settings.load"), tone: "error" }
    : null;
  const shownTimezoneFeedback = timezoneFeedback ?? loadFeedback;
  const notificationFeedback: SettingsFeedback | null = statusMessage
    ? { message: statusMessage, tone: "info" }
    : null;
  const notificationsOn = Boolean(pushToken);

  if (page === "availability") {
    return renderAvailability(closePage);
  }

  if (page === "language") {
    return (
      <SettingsPageLayout
        title={t("settings.language.title")}
        subtitle={t("settings.language.subtitle")}
        onBack={closePage}
      >
        <LanguageSwitch locale={locale} onLocaleChange={onLocaleChange} />
      </SettingsPageLayout>
    );
  }

  if (page === "timezone") {
    return (
      <SettingsPageLayout
        title={t("settings.timezone.title")}
        subtitle={t("settings.timezone.subtitle")}
        onBack={closePage}
      >
        <TimezoneDropdown
          value={selectedTimezone}
          onChange={(value) => {
            setTimezoneDraft(value);
            setTimezoneFeedback(null);
          }}
        />
        {shownTimezoneFeedback ? <AlertBox {...shownTimezoneFeedback} /> : null}
        <View style={shownTimezoneFeedback ? null : styles.pageAction}>
          <PrimaryButton
            label={timezoneSaving ? t("settings.timezone.saving") : t("settings.timezone.save")}
            disabled={timezoneSaving}
            onPress={saveTimezone}
          />
        </View>
      </SettingsPageLayout>
    );
  }

  if (page === "notifications") {
    return (
      <SettingsPageLayout
        title={t("settings.notifications.title")}
        subtitle={t("settings.notifications.subtitle")}
        onBack={closePage}
      >
        {notificationFeedback ? <AlertBox {...notificationFeedback} /> : null}
        <View
          accessibilityLabel={t("settings.notifications.choiceLabel")}
          accessibilityRole="radiogroup"
          style={styles.notificationOptions}
        >
          <NotificationRadioOption
            label={t("settings.notifications.on")}
            helper={t("settings.notifications.onHelper")}
            selected={notificationsOn}
            disabled={registering}
            onPress={() => {
              if (!notificationsOn) {
                void register();
              }
            }}
          />
          <NotificationRadioOption
            label={t("settings.notifications.off")}
            helper={t("settings.notifications.offHelper")}
            selected={loaded && !notificationsOn}
            disabled={registering}
            onPress={() => {
              if (notificationsOn) {
                void disable();
              }
            }}
          />
        </View>
      </SettingsPageLayout>
    );
  }

  const localeOption = LOCALE_OPTIONS.find((option) => option.value === locale);

  function rowRef(row: SettingsPage) {
    return (view: View | null) => {
      rows.current[row] = view;
    };
  }

  return (
    <ScreenScroll scrollOffset={menuOffset}>
      <Text accessibilityRole="header" style={[styles.title, styles.menuTitle]}>
        {t("settings.account.title")}
      </Text>

      <SettingsGroup title={t("settings.group.account")}>
        <View style={styles.identity}>
          <Text style={styles.name}>{user.displayName}</Text>
          <Text style={styles.email}>{user.email}</Text>
        </View>
        <SettingsRow
          label={t("settings.signOut")}
          Icon={LogOut}
          opensPage={false}
          onPress={signOut}
        />
      </SettingsGroup>

      <SettingsGroup title={t("settings.group.preferences")}>
        <SettingsRow
          ref={rowRef("language")}
          label={t("settings.language.title")}
          value={localeOption ? t(localeOption.labelKey) : undefined}
          Icon={Languages}
          onPress={() => openPage("language")}
        />
        <SettingsRow
          ref={rowRef("timezone")}
          label={t("settings.timezone.title")}
          value={timezone ?? undefined}
          feedback={shownTimezoneFeedback}
          Icon={Globe}
          onPress={() => openPage("timezone")}
        />
      </SettingsGroup>

      <SettingsGroup title={t("settings.group.reminders")}>
        <SettingsRow
          ref={rowRef("notifications")}
          label={t("settings.notifications.title")}
          value={
            loaded
              ? t(notificationsOn ? "settings.notifications.on" : "settings.notifications.off")
              : undefined
          }
          feedback={notificationFeedback}
          Icon={Bell}
          onPress={() => openPage("notifications")}
        />
        <SettingsRow
          ref={rowRef("availability")}
          label={t("settings.availability.title")}
          Icon={CalendarClock}
          onPress={() => openPage("availability")}
        />
      </SettingsGroup>

      <SettingsGroup title={t("settings.reset.title")}>
        <View style={styles.reset}>
          <Text style={styles.resetBody}>{t("settings.reset.body")}</Text>
          {resetFeedback ? <AlertBox {...resetFeedback} /> : null}
          <TouchableOpacity
            accessibilityRole="button"
            style={[
              styles.resetButton,
              resetFeedback ? null : styles.resetButtonSpaced,
              resetting ? styles.disabled : null,
            ]}
            disabled={resetting}
            onPress={confirmReset}
          >
            <Text style={styles.resetButtonText}>
              {resetting ? t("settings.reset.working") : t("settings.reset.button")}
            </Text>
          </TouchableOpacity>
        </View>
      </SettingsGroup>

      {isDevMode() ? (
        <>
          <FormField label={t("auth.apiUrl.label")}>
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              value={apiBaseUrl}
              onChangeText={(value) => {
                setApiBaseUrl(value);
                setSaved(false);
              }}
              style={formInputStyles.input}
              placeholder={t("auth.apiUrl.placeholder")}
              placeholderTextColor={colors.textSubtle}
            />
          </FormField>

          {saved ? <AlertBox message={t("common.settingsSaved")} tone="info" /> : null}

          <PrimaryButton label={t("common.saveSettings")} onPress={saveSettings} />
        </>
      ) : null}
    </ScreenScroll>
  );
}

function SettingsPageLayout({
  title,
  subtitle,
  onBack,
  children,
}: {
  title: string;
  subtitle: string;
  onBack: () => void;
  children: ReactNode;
}) {
  const heading = useRef<Text>(null);

  useEffect(() => focusAfterContentChange(() => heading.current), []);

  return (
    <ScreenScroll>
      <BackLink label={t("nav.settings")} onPress={onBack} />
      <Text ref={heading} accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      {children}
    </ScreenScroll>
  );
}

function TimezoneDropdown({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const options = useMemo(() => {
    if (TIMEZONE_OPTIONS.includes(value as (typeof TIMEZONE_OPTIONS)[number])) {
      return [...TIMEZONE_OPTIONS];
    }

    return [value, ...TIMEZONE_OPTIONS];
  }, [value]);

  return (
    <View style={styles.dropdownWrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.dropdownButton}
        onPress={() => setOpen((current) => !current)}
      >
        <Text style={styles.dropdownButtonText}>{value || t("settings.timezone.placeholder")}</Text>
        <View style={[styles.dropdownChevron, open ? styles.dropdownChevronOpen : null]}>
          <ChevronDown size={16} color={colors.textMuted} />
        </View>
      </Pressable>

      {open ? (
        <View style={styles.dropdownMenu}>
          {options.map((option) => {
            const selected = option === value;

            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.dropdownOption, selected ? styles.dropdownOptionSelected : null]}
                onPress={() => {
                  onChange(option);
                  setOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.dropdownOptionText,
                    selected ? styles.dropdownOptionTextSelected : null,
                  ]}
                >
                  {option}
                </Text>
                {selected ? <Check size={16} color={colors.primary} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function NotificationRadioOption({
  disabled,
  helper,
  label,
  onPress,
  selected,
}: {
  disabled: boolean;
  helper: string;
  label: string;
  onPress: () => void;
  selected: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      style={[
        styles.notificationOption,
        selected ? styles.notificationOptionSelected : null,
        disabled ? styles.disabled : null,
      ]}
      onPress={onPress}
    >
      <View style={[styles.radioOuter, selected ? styles.radioOuterSelected : null]}>
        {selected ? <View style={styles.radioInner} /> : null}
      </View>
      <View style={styles.notificationOptionText}>
        <Text style={styles.notificationOptionLabel}>{label}</Text>
        <Text style={styles.notificationOptionHelper}>{helper}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 38,
  },
  menuTitle: {
    marginBottom: spacing.xl,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    marginTop: spacing.xs,
  },
  pageAction: {
    marginTop: spacing.lg,
  },
  identity: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  name: {
    color: colors.text,
    fontFamily: fonts.bodySemibold,
    fontSize: 16,
    lineHeight: 22,
  },
  email: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  reset: {
    padding: spacing.lg,
  },
  resetBody: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  resetButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.errorBg,
    borderColor: colors.error,
    borderRadius: radius.md,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: spacing.md,
  },
  resetButtonSpaced: {
    marginTop: spacing.md,
  },
  resetButtonText: {
    color: colors.error,
    fontFamily: fonts.bodySemibold,
    fontSize: 14,
  },
  disabled: {
    opacity: 0.55,
  },
  dropdownWrap: {
    marginTop: spacing.md,
  },
  dropdownButton: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.borderSubtle,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  dropdownButtonText: {
    color: colors.text,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  dropdownChevron: {
    marginLeft: spacing.sm,
  },
  dropdownChevronOpen: {
    transform: [{ rotate: "180deg" }],
  },
  dropdownMenu: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    marginTop: spacing.sm,
    overflow: "hidden",
  },
  dropdownOption: {
    alignItems: "center",
    borderBottomColor: colors.borderSubtle,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: spacing.md,
  },
  dropdownOptionSelected: {
    backgroundColor: colors.primaryMuted,
  },
  dropdownOptionText: {
    color: colors.textMuted,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 14,
  },
  dropdownOptionTextSelected: {
    color: colors.primary,
    fontFamily: fonts.bodySemibold,
  },
  notificationOptions: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  notificationOption: {
    alignItems: "center",
    backgroundColor: colors.bg,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 58,
    padding: spacing.md,
  },
  notificationOptionSelected: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  notificationOptionText: {
    flex: 1,
  },
  notificationOptionLabel: {
    color: colors.text,
    fontFamily: fonts.bodySemibold,
    fontSize: 14,
    lineHeight: 20,
  },
  notificationOptionHelper: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    marginTop: spacing.xs,
  },
  radioOuter: {
    alignItems: "center",
    borderColor: colors.textMuted,
    borderRadius: radius.round,
    borderWidth: 1.5,
    height: 20,
    justifyContent: "center",
    width: 20,
  },
  radioOuterSelected: {
    borderColor: colors.primary,
  },
  radioInner: {
    backgroundColor: colors.primary,
    borderRadius: radius.round,
    height: 10,
    width: 10,
  },
});
