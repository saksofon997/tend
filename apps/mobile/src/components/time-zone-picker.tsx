import { useFocusReturn } from "@/hooks/useFocusReturn";
import { colors, fonts, radius, spacing } from "@/theme";
import { keyboardAvoidingBehavior } from "@/utils/keyboardAvoidance";
import { TransitionModal } from "@components/transition-modal";
import { t } from "@i18n";
import {
  type TimeZoneRow,
  describeTimeZone,
  findTimeZones,
  isSameTimeZone,
  listTimeZones,
} from "@utils/timeZones";
import { deviceTimeZone } from "@utils/timezone";
import { Check, ChevronDown, Search } from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface TimeZonePickerProps {
  value: string | null;
  savedValue: string | null;
  disabled?: boolean;
  onChange: (value: string) => void;
}

type ListEntry =
  | { kind: "heading"; key: string; label: string }
  | { kind: "zone"; key: string; zone: TimeZoneRow };

export function TimeZonePicker({
  value,
  savedValue,
  disabled = false,
  onChange,
}: TimeZonePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = value ? describeTimeZone(value) : null;
  const { ref: triggerRef, returnFocus, cancelFocusReturn } = useFocusReturn();

  function openSearch() {
    cancelFocusReturn();
    setOpen(true);
  }

  function closeSearch() {
    Keyboard.dismiss();
    setOpen(false);
    returnFocus();
  }

  return (
    <>
      <Pressable
        ref={triggerRef}
        accessibilityRole="button"
        accessibilityLabel={
          selected
            ? `${t("settings.timezone.choose")}: ${selected.city}, ${selected.region}`
            : t("settings.timezone.choose")
        }
        accessibilityState={{ disabled, expanded: open }}
        disabled={disabled}
        style={styles.trigger}
        onPress={openSearch}
      >
        <View style={styles.labels}>
          <Text style={styles.city}>{selected?.city ?? t("settings.timezone.choose")}</Text>
          {selected ? <Text style={styles.detail}>{selected.region}</Text> : null}
        </View>
        <ChevronDown size={16} color={colors.textMuted} />
      </Pressable>

      <TransitionModal
        translucentBars
        visible={open}
        onRequestClose={closeSearch}
        surfaceStyle={styles.screen}
      >
        <TimeZoneSearch
          value={value}
          savedValue={savedValue}
          onCancel={closeSearch}
          onSelect={(timezone) => {
            onChange(timezone);
            closeSearch();
          }}
        />
      </TransitionModal>
    </>
  );
}

function TimeZoneSearch({
  value,
  savedValue,
  onCancel,
  onSelect,
}: {
  value: string | null;
  savedValue: string | null;
  onCancel: () => void;
  onSelect: (value: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const zones = useMemo(() => listTimeZones(), []);
  const entries = useMemo(() => {
    const { pinned, others } = findTimeZones({
      zones,
      query,
      saved: savedValue,
      device: deviceTimeZone(),
    });
    const section = (key: string, label: string, rows: TimeZoneRow[]): ListEntry[] =>
      rows.length === 0
        ? []
        : [
            { kind: "heading", key, label },
            ...rows.map((zone) => ({ kind: "zone" as const, key: zone.id, zone })),
          ];

    return [
      ...section("pinned", t("settings.timezone.suggested"), pinned),
      ...section("others", t("settings.timezone.all"), others),
    ];
  }, [zones, query, savedValue]);

  return (
    <View
      style={[
        styles.flex,
        {
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
          paddingTop: insets.top,
        },
      ]}
    >
      <KeyboardAvoidingView behavior={keyboardAvoidingBehavior(Platform.OS)} style={styles.flex}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>
            {t("settings.timezone.choose")}
          </Text>
          <Pressable accessibilityRole="button" style={styles.cancel} onPress={onCancel}>
            <Text style={styles.cancelText}>{t("common.cancel")}</Text>
          </Pressable>
        </View>

        <View style={styles.searchField}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            accessibilityLabel={t("settings.timezone.searchLabel")}
            autoCorrect={false}
            placeholder={t("settings.timezone.searchPlaceholder")}
            placeholderTextColor={colors.textSubtle}
            returnKeyType="search"
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
          />
        </View>

        <FlatList
          data={entries}
          keyExtractor={(entry) => entry.key}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={<Text style={styles.empty}>{t("settings.timezone.noResults")}</Text>}
          renderItem={({ item }) =>
            item.kind === "heading" ? (
              <Text accessibilityRole="header" style={styles.heading}>
                {item.label}
              </Text>
            ) : (
              <ZoneOption
                zone={item.zone}
                selected={isSameTimeZone(item.zone.id, value)}
                onPress={() => onSelect(item.zone.id)}
              />
            )
          }
        />
      </KeyboardAvoidingView>
    </View>
  );
}

function ZoneOption({
  zone,
  selected,
  onPress,
}: {
  zone: TimeZoneRow;
  selected: boolean;
  onPress: () => void;
}) {
  const detail = [
    zone.region,
    zone.isSaved ? t("settings.timezone.current") : null,
    zone.isDevice ? t("settings.timezone.device") : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.option, selected ? styles.optionSelected : null]}
      onPress={onPress}
    >
      <View style={styles.labels}>
        <Text style={styles.city}>{zone.city}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      {selected ? <Check size={18} color={colors.primary} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  trigger: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.borderSubtle,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.md,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  screen: {
    backgroundColor: colors.bg,
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  title: {
    color: colors.text,
    flexShrink: 1,
    fontFamily: fonts.display,
    fontSize: 22,
  },
  cancel: {
    justifyContent: "center",
    marginLeft: "auto",
    minHeight: 48,
    minWidth: 48,
  },
  cancelText: {
    color: colors.primary,
    fontFamily: fonts.bodySemibold,
    fontSize: 16,
    textAlign: "right",
  },
  searchField: {
    alignItems: "center",
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  searchInput: {
    color: colors.text,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 16,
    minHeight: 48,
  },
  listContent: {
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  heading: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemibold,
    fontSize: 14,
    paddingBottom: spacing.xs,
    paddingTop: spacing.lg,
  },
  option: {
    alignItems: "center",
    borderBottomColor: colors.borderSubtle,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 56,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  optionSelected: {
    backgroundColor: colors.primaryMuted,
  },
  labels: {
    flex: 1,
  },
  city: {
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 16,
  },
  detail: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
  },
  empty: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 16,
    paddingVertical: spacing.xl,
    textAlign: "center",
  },
});
