import { createSurfaceTransition } from "@utils/surfaceTransition";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Animated, Easing, Keyboard, StyleSheet, View } from "react-native";

const DURATION_MS = 200;
const OFFSET = 32;

interface ForwardSurfaceProps {
  base: ReactNode;
  /** The screen on top of base, or null to return to base. */
  overlay: ReactNode | null;
  reduceMotion: boolean;
  onSettled: (open: boolean) => void;
}

/** Base stays mounted underneath, so its scroll position and selection survive the trip. */
export function ForwardSurface({ base, overlay, reduceMotion, onSettled }: ForwardSurfaceProps) {
  const open = overlay !== null;
  const progress = useRef(new Animated.Value(0)).current;
  const retained = useRef(overlay);
  const [present, setPresent] = useState(open);
  const [wasOpen, setWasOpen] = useState(open);
  const [visit, setVisit] = useState(0);
  const settled = useRef(onSettled);
  settled.current = onSettled;
  const [transition] = useState(() =>
    createSurfaceTransition((nextOpen) => {
      if (!nextOpen) {
        setPresent(false);
      }
      settled.current(nextOpen);
    }),
  );

  if (open) {
    retained.current = overlay;
  }
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setPresent(true);
      setVisit((current) => current + 1);
    }
  }

  useEffect(() => {
    if (!open) {
      Keyboard.dismiss();
    }

    return transition(open, reduceMotion, {
      jump: (value) => progress.setValue(value),
      animate: (value, onEnd) => {
        const animation = Animated.timing(progress, {
          duration: DURATION_MS,
          easing: Easing.bezier(0.25, 0.1, 0.25, 1),
          toValue: value,
          useNativeDriver: true,
        });
        animation.start(({ finished }) => onEnd(finished));
        return () => animation.stop();
      },
    });
  }, [open, progress, reduceMotion, transition]);

  return (
    <View style={styles.surface}>
      <View
        collapsable={false}
        pointerEvents={open ? "none" : "auto"}
        accessibilityElementsHidden={open}
        importantForAccessibility={open ? "no-hide-descendants" : "auto"}
        style={styles.surface}
      >
        {base}
      </View>
      {open || present ? (
        <Animated.View
          pointerEvents={open ? "auto" : "none"}
          accessibilityElementsHidden={!open}
          importantForAccessibility={open ? "auto" : "no-hide-descendants"}
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: progress,
              transform: [
                {
                  translateX: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [OFFSET, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View key={visit} style={styles.surface}>
            {open ? overlay : retained.current}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    flex: 1,
  },
});
