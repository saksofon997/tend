import { colors, fonts, radius, spacing } from "@/theme";
import { t } from "@i18n";
import { createTransition } from "@utils/transition";
import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text } from "react-native";

const ENTER_MS = 240;
const LEAVE_MS = 180;
const UNDO_MS = 6000;
const RISE_PX = 12;

interface UndoToastProps {
  eventId: string;
  message: string;
  reducedMotion: boolean;
  onUndo: () => void;
  onDismiss: () => void;
}

/** Stays mounted when a newer tend takes over, so Undo keeps its place, focus and full time. */
export function UndoToast({ eventId, message, reducedMotion, onUndo, onDismiss }: UndoToastProps) {
  const latest = useRef({ onDismiss, reducedMotion });
  latest.current = { onDismiss, reducedMotion };
  const [{ shown, transition }] = useState(() => {
    const shown = new Animated.Value(0);
    return { shown, transition: createTransition(shown, 0, true) };
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: a newer tend restarts the time to undo.
  useEffect(() => {
    const ms = (duration: number) => (latest.current.reducedMotion ? 0 : duration);
    void transition.to(1, ms(ENTER_MS));
    const timer = setTimeout(async () => {
      if (await transition.to(0, ms(LEAVE_MS))) {
        latest.current.onDismiss();
      }
    }, ENTER_MS + UNDO_MS);
    return () => clearTimeout(timer);
  }, [eventId, transition]);

  useEffect(() => {
    if (reducedMotion) {
      transition.finish();
    }
  }, [reducedMotion, transition]);

  useEffect(() => () => transition.stop(), [transition]);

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
        <Pressable accessibilityRole="button" onPress={onUndo} style={styles.undo}>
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
