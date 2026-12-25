import { LIFE_AREA_ORDER } from "@/constants";
import { colors, dewSoft, fonts, radius, spacing } from "@/theme";
import { lifeAreaIcon } from "@components/life-area-icon";
import { lifeAreaLabel, t } from "@i18n";
import type { LifeArea } from "@tend/domain";
import { Check, ChevronDown } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

// TalkBack restores its own focus as the dialog closes and ignores "focus"; a late hover wins.
export const FOCUS_RETURN_DELAY_MS = 500;

const CHOICES: Array<LifeArea | null> = [null, ...LIFE_AREA_ORDER];

function choiceLabel(area: LifeArea | null) {
  return area ? lifeAreaLabel(area) : t("common.none");
}

export function LifeAreaPicker({
  selected,
  onChange,
}: {
  selected: LifeArea | null;
  onChange: (area: LifeArea | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<View>(null);
  const focusTimer = useRef<ReturnType<typeof setTimeout>>(0);
  const SelectedIcon = selected ? lifeAreaIcon(selected) : null;

  useEffect(() => () => clearTimeout(focusTimer.current), []);

  function openList() {
    clearTimeout(focusTimer.current);
    Keyboard.dismiss();
    setOpen(true);
  }

  function closeList() {
    setOpen(false);
    focusTimer.current = setTimeout(() => {
      if (triggerRef.current) {
        AccessibilityInfo.sendAccessibilityEvent(triggerRef.current, "viewHoverEnter");
      }
    }, FOCUS_RETURN_DELAY_MS);
  }

  return (
    <>
      <Pressable
        ref={triggerRef}
        accessibilityRole="button"
        accessibilityLabel={`${t("items.add.lifeArea.label")}: ${choiceLabel(selected)}`}
        accessibilityState={{ expanded: open }}
        onPress={openList}
        style={({ pressed }) => [styles.trigger, pressed ? styles.pressed : null]}
      >
        {SelectedIcon ? (
          <SelectedIcon size={18} strokeWidth={1.5} color={colors.textMuted} />
        ) : null}
        <Text style={styles.triggerText}>{choiceLabel(selected)}</Text>
        <ChevronDown size={16} strokeWidth={1.5} color={colors.textMuted} />
      </Pressable>

      <Modal
        animationType="fade"
        navigationBarTranslucent
        statusBarTranslucent
        transparent
        visible={open}
        onRequestClose={closeList}
      >
        <View style={styles.overlay}>
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            style={styles.backdrop}
            onPress={closeList}
          />
          <View style={styles.dialog}>
            <Text accessibilityRole="header" style={styles.title}>
              {t("items.add.lifeArea.label")}
            </Text>
            <ScrollView accessibilityRole="radiogroup" style={styles.list}>
              {CHOICES.map((area) => {
                const checked = area === selected;
                const Icon = area ? lifeAreaIcon(area) : null;

                return (
                  <Pressable
                    key={area ?? "none"}
                    accessibilityRole="radio"
                    accessibilityState={{ checked }}
                    onPress={() => {
                      onChange(area);
                      closeList();
                    }}
                    style={({ pressed }) => [
                      styles.option,
                      checked ? styles.optionSelected : null,
                      pressed ? styles.pressed : null,
                    ]}
                  >
                    <View style={styles.iconSlot}>
                      {/* Keyed: Lucide blanks an icon whose color changes in place. */}
                      {Icon ? (
                        <Icon
                          key={checked ? "on" : "off"}
                          size={18}
                          strokeWidth={1.5}
                          color={checked ? colors.primaryPressed : colors.textMuted}
                        />
                      ) : null}
                    </View>
                    <Text style={[styles.optionText, checked ? styles.optionTextSelected : null]}>
                      {choiceLabel(area)}
                    </Text>
                    <View style={styles.iconSlot}>
                      {checked ? <Check size={18} color={colors.primaryPressed} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable accessibilityRole="button" onPress={closeList} style={styles.cancel}>
              <Text style={styles.cancelText}>{t("common.cancel")}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    ...dewSoft,
    alignItems: "center",
    borderRadius: radius.md,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  triggerText: {
    color: colors.text,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  pressed: {
    opacity: 0.8,
  },
  overlay: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxxl * 2,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(63, 56, 47, 0.4)",
  },
  dialog: {
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    elevation: 8,
    flexShrink: 1,
    overflow: "hidden",
    paddingTop: spacing.lg,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 20,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  list: {
    flexGrow: 0,
    flexShrink: 1,
  },
  option: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  optionSelected: {
    backgroundColor: colors.primaryMuted,
  },
  iconSlot: {
    alignItems: "center",
    width: 20,
  },
  optionText: {
    color: colors.text,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  optionTextSelected: {
    color: colors.primaryPressed,
    fontFamily: fonts.bodySemibold,
  },
  cancel: {
    alignItems: "flex-end",
    borderTopColor: colors.borderSubtle,
    borderTopWidth: 1,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  cancelText: {
    color: colors.primary,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
});
