import { colors, fonts, radius, spacing } from "@/theme";
import { t } from "@i18n";
import type { Undoable } from "@utils/homeTends";
import { createTransition } from "@utils/transition";
import { createUndoMotion } from "@utils/undoMotion";
import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text } from "react-native";

const RISE_PX = 12;

interface UndoToastProps {
  undoable: Undoable;
  message: string;
  reducedMotion: boolean;
  onUndo: () => void;
  onDismiss: () => void;
}

/** Stays mounted when a newer tend takes over, so Undo keeps its place, focus and full time. */
export function UndoToast({ undoable, message, reducedMotion, onUndo, onDismiss }: UndoToastProps) {
  const latest = useRef({ onDismiss, reducedMotion });
  latest.current = { onDismiss, reducedMotion };
  const [{ shown, motion }] = useState(() => {
    const shown = new Animated.Value(0);
    const motion = createUndoMotion({
      shown: createTransition(shown, 0, true),
      reducedMotion: () => latest.current.reducedMotion,
      onDismiss: () => latest.current.onDismiss(),
      schedule: (action, ms) => {
        const timer = setTimeout(action, ms);
        return () => clearTimeout(timer);
      },
    });
    return { motion, shown };
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: a newer tend restarts the time to undo.
  useEffect(() => motion.show(), [undoable, motion]);

  useEffect(() => {
    if (reducedMotion) {
      motion.finish();
    }
  }, [reducedMotion, motion]);

  useEffect(() => () => motion.stop(), [motion]);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        {
          transform: [
            { translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [RISE_PX, 0] }) },
          ],
        },
      ]}
    >
      {/* Android draws an elevation shadow at full strength unless its own view fades. */}
      <Animated.View accessibilityLiveRegion="polite" style={[styles.toast, { opacity: shown }]}>
        <Text numberOfLines={2} style={styles.message}>
          {message}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => motion.undo(onUndo)}
          style={styles.undo}
        >
          <Text style={styles.undoText}>{t("common.undo")}</Text>
        </Pressable>
      </Animated.View>
    </Animated.View>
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
    paddingVertical: spacing.sm,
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
