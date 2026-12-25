import { colors, fonts, radius, spacing } from "@/theme";
import { useFocusReturn } from "@hooks/useFocusReturn";
import { t } from "@i18n";
import { pickerTriggerAccessibility } from "@utils/pickerAccessibility";
import { centeredScrollOffset, timeMenuPosition } from "@utils/timeMenu";
import { endTimeOptions, normalizeTimeValue, startTimeOptions } from "@utils/timeOptions";
import { Check, ChevronDown } from "lucide-react-native";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface TimeSelectProps {
  value: string;
  onChange: (value: string) => void;
  afterTime?: string;
  day: string;
  endpoint: string;
  disabled?: boolean;
}

type TriggerLayout = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export function TimeSelect({
  value,
  onChange,
  afterTime,
  day,
  endpoint,
  disabled = false,
}: TimeSelectProps) {
  const scrollRef = useRef<ScrollView>(null);
  const viewportHeight = useRef(0);
  const selectedRow = useRef<{ y: number; height: number } | null>(null);
  const triggerRef = useRef<View>(null);
  const { ref: buttonRef, returnFocus } = useFocusReturn();
  const [open, setOpen] = useState(false);
  const [triggerLayout, setTriggerLayout] = useState<TriggerLayout | null>(null);
  const { width: windowWidth, height: windowHeight, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const options = useMemo(
    () => (afterTime ? endTimeOptions(value, afterTime) : startTimeOptions(value)),
    [value, afterTime],
  );
  const displayValue = normalizeTimeValue(value);
  const describe = (time: string) => t("availability.timeLabel", { day, endpoint, value: time });

  const scrollToSelection = useCallback(() => {
    const row = selectedRow.current;

    if (row && viewportHeight.current > 0) {
      scrollRef.current?.scrollTo({
        y: centeredScrollOffset(row, viewportHeight.current),
        animated: false,
      });
    }
  }, []);

  const closeMenu = useCallback(() => {
    setOpen(false);
    returnFocus();
  }, [returnFocus]);

  const openMenu = useCallback(() => {
    viewportHeight.current = 0;
    selectedRow.current = null;
    // Not measureInWindow: on Android it drops the status bar, which the modal covers.
    triggerRef.current?.measure((_x, _y, width, height, pageX, pageY) => {
      setTriggerLayout({ x: pageX, y: pageY, width, height });
      setOpen(true);
    });
  }, []);

  const toggleMenu = useCallback(() => {
    if (open) {
      closeMenu();
      return;
    }

    openMenu();
  }, [closeMenu, open, openMenu]);

  const menuPosition = useMemo(
    () =>
      triggerLayout
        ? timeMenuPosition(
            triggerLayout,
            { width: windowWidth, height: windowHeight },
            insets,
            fontScale,
          )
        : null,
    [triggerLayout, windowWidth, windowHeight, insets, fontScale],
  );

  return (
    <>
      <View ref={triggerRef} collapsable={false} style={styles.wrap}>
        <Pressable
          ref={buttonRef}
          {...pickerTriggerAccessibility(`${day}, ${endpoint}`, displayValue, open)}
          accessibilityState={{ disabled, expanded: open }}
          disabled={disabled}
          style={[styles.button, disabled ? styles.buttonDisabled : null]}
          onPress={toggleMenu}
        >
          <Text style={styles.buttonText}>{displayValue}</Text>
          <View style={[styles.chevron, open ? styles.chevronOpen : null]}>
            <ChevronDown size={16} color={colors.textMuted} />
          </View>
        </Pressable>
      </View>

      <Modal
        animationType="fade"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        visible={open}
        onRequestClose={closeMenu}
      >
        <View style={styles.overlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("availability.closeTimeMenu")}
            style={styles.backdrop}
            onPress={closeMenu}
          />

          {menuPosition ? (
            <View accessibilityViewIsModal style={[styles.menu, menuPosition]}>
              <ScrollView
                ref={scrollRef}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                style={{ maxHeight: menuPosition.maxHeight }}
                onLayout={(event) => {
                  viewportHeight.current = event.nativeEvent.layout.height;
                  scrollToSelection();
                }}
                onContentSizeChange={scrollToSelection}
              >
                {options.map((option) => {
                  const selected = option === displayValue;

                  return (
                    <Pressable
                      key={option}
                      accessibilityRole="button"
                      accessibilityLabel={describe(option)}
                      accessibilityState={{ selected }}
                      style={[styles.option, selected ? styles.optionSelected : null]}
                      onLayout={
                        selected
                          ? (event) => {
                              selectedRow.current = event.nativeEvent.layout;
                              scrollToSelection();
                            }
                          : undefined
                      }
                      onPress={() => {
                        onChange(option);
                        closeMenu();
                      }}
                    >
                      <Text
                        style={[styles.optionText, selected ? styles.optionTextSelected : null]}
                      >
                        {option}
                      </Text>
                      {selected ? <Check size={16} color={colors.primary} /> : null}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexGrow: 1,
  },
  button: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.borderSubtle,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: 48,
    paddingHorizontal: spacing.md,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  buttonText: {
    color: colors.text,
    flexGrow: 1,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  chevron: {
    marginLeft: spacing.sm,
  },
  chevronOpen: {
    transform: [{ rotate: "180deg" }],
  },
  overlay: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "transparent",
  },
  menu: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    elevation: 8,
    overflow: "hidden",
    position: "absolute",
    shadowColor: "#2c2925",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    zIndex: 1,
  },
  option: {
    alignItems: "center",
    borderBottomColor: colors.borderSubtle,
    borderBottomWidth: 1,
    flexDirection: "row",
    minHeight: 44,
    paddingHorizontal: spacing.md,
  },
  optionSelected: {
    backgroundColor: colors.primaryMuted,
  },
  optionText: {
    color: colors.textMuted,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 14,
  },
  optionTextSelected: {
    color: colors.primary,
    fontFamily: fonts.bodySemibold,
  },
});
