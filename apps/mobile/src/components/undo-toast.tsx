import { colors, fonts, radius, spacing } from "@/theme";
import { t } from "@i18n";
import { useEffect, useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

const UNDO_MS = 6000;

interface UndoToastProps {
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
}

export function UndoToast({ message, onUndo, onDismiss }: UndoToastProps) {
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;

  useEffect(() => {
    const timer = setTimeout(() => dismiss.current(), UNDO_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View pointerEvents="box-none" style={styles.wrap}>
      <View accessibilityLiveRegion="polite" style={styles.toast}>
        <Text numberOfLines={1} style={styles.message}>
          {message}
        </Text>
        <Pressable accessibilityRole="button" onPress={onUndo} style={styles.undo}>
          <Text style={styles.undoText}>{t("common.undo")}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    bottom: spacing.xxxl,
    left: spacing.lg,
    position: "absolute",
    right: spacing.lg,
  },
  toast: {
    alignItems: "center",
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    elevation: 3,
    flexDirection: "row",
    maxWidth: "100%",
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
  },
  message: {
    color: colors.text,
    flexShrink: 1,
    fontFamily: fonts.body,
    fontSize: 14,
  },
  undo: {
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: spacing.md,
  },
  undoText: {
    color: colors.primary,
    fontFamily: fonts.bodySemibold,
    fontSize: 14,
  },
});
