import { LIFE_AREA_ORDER } from "@/constants";
import { colors, dew, fonts, radius, spacing } from "@/theme";
import { lifeAreaIcon } from "@components/life-area-icon";
import { lifeAreaLabel, t } from "@i18n";
import { PRESETS_BY_AREA } from "@tend/domain";
import type { TendPreset } from "@tend/domain";
import { formatRhythm } from "@utils/rhythm";
import { Check, ChevronDown, X } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface PresetSuggestionsSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (preset: TendPreset) => void;
  selectedName: string;
}

export function PresetSuggestionsSheet({
  visible,
  onClose,
  onSelect,
  selectedName,
}: PresetSuggestionsSheetProps) {
  const insets = useSafeAreaInsets();
  const [area, setArea] = useState(LIFE_AREA_ORDER[0]);
  const [choosingArea, setChoosingArea] = useState(false);
  const AreaIcon = lifeAreaIcon(area);

  function close() {
    setChoosingArea(false);
    onClose();
  }

  function handleBack() {
    if (choosingArea) {
      setChoosingArea(false);
      return;
    }

    close();
  }

  return (
    <Modal
      animationType="fade"
      navigationBarTranslucent
      statusBarTranslucent
      transparent
      visible={visible}
      onRequestClose={handleBack}
    >
      <View style={styles.overlay}>
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          style={styles.backdrop}
          onPress={close}
        />

        <View accessibilityViewIsModal style={styles.sheet}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              {t("items.add.suggestions.label")}
            </Text>
            <Pressable
              accessibilityLabel={t("items.add.suggestions.close")}
              accessibilityRole="button"
              style={({ pressed }) => [styles.closeButton, pressed ? styles.pressed : null]}
              onPress={close}
            >
              <X size={20} strokeWidth={1.5} color={colors.textMuted} />
            </Pressable>
          </View>

          <Pressable
            accessibilityLabel={`${t("items.add.lifeArea.label")}, ${lifeAreaLabel(area)}`}
            accessibilityRole="button"
            accessibilityState={{ expanded: choosingArea }}
            style={({ pressed }) => [styles.areaButton, pressed ? styles.pressed : null]}
            onPress={() => setChoosingArea((open) => !open)}
          >
            <AreaIcon size={20} strokeWidth={1.5} color={colors.primary} />
            <View style={styles.rowText}>
              <Text style={styles.rowDetail}>{t("items.add.lifeArea.label")}</Text>
              <Text style={styles.rowTitle}>{lifeAreaLabel(area)}</Text>
            </View>
            <View style={choosingArea ? styles.chevronOpen : null}>
              <ChevronDown size={20} strokeWidth={1.5} color={colors.textMuted} />
            </View>
          </Pressable>

          <ScrollView
            key={choosingArea ? "areas" : area}
            contentContainerStyle={{ paddingBottom: insets.bottom + spacing.lg }}
            style={styles.list}
          >
            {choosingArea
              ? LIFE_AREA_ORDER.map((option) => {
                  const Icon = lifeAreaIcon(option);

                  return (
                    <SheetRow
                      key={option}
                      icon={<Icon size={20} strokeWidth={1.5} color={colors.textMuted} />}
                      selected={option === area}
                      title={lifeAreaLabel(option)}
                      onPress={() => {
                        setArea(option);
                        setChoosingArea(false);
                      }}
                    />
                  );
                })
              : PRESETS_BY_AREA[area].map((preset) => (
                  <SheetRow
                    key={preset.name}
                    detail={`${formatRhythm(preset.rhythmDays)} · ${t(
                      preset.type === "must" ? "type.must" : "type.want",
                    )}`}
                    selected={preset.name === selectedName}
                    title={preset.name}
                    onPress={() => onSelect(preset)}
                  />
                ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function SheetRow({
  detail,
  icon,
  onPress,
  selected,
  title,
}: {
  detail?: string;
  icon?: ReactNode;
  onPress: () => void;
  selected: boolean;
  title: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.row,
        selected ? styles.rowSelected : null,
        pressed ? styles.pressed : null,
      ]}
      onPress={onPress}
    >
      {icon}
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        {detail ? <Text style={styles.rowDetail}>{detail}</Text> : null}
      </View>
      {selected ? <Check size={20} strokeWidth={1.5} color={colors.primary} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.text,
    opacity: 0.4,
  },
  sheet: {
    backgroundColor: dew.fallback,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    height: "85%",
    paddingTop: spacing.md,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
  },
  title: {
    color: colors.text,
    flex: 1,
    fontFamily: fonts.display,
    fontSize: 22,
  },
  closeButton: {
    alignItems: "center",
    borderRadius: radius.round,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  areaButton: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chevronOpen: {
    transform: [{ rotate: "180deg" }],
  },
  list: {
    flex: 1,
  },
  row: {
    alignItems: "center",
    borderBottomColor: colors.borderSubtle,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  rowSelected: {
    backgroundColor: colors.primaryMuted,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 16,
  },
  rowDetail: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
  },
  pressed: {
    backgroundColor: colors.subtle,
  },
});
