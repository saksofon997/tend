import { colors, radius } from "@/theme";
import { type ReactNode, useEffect, useState } from "react";
import { Animated, Easing, type StyleProp, StyleSheet, type ViewStyle } from "react-native";

export const MONTH_SLIDE_MS = 180;
export const SELECTION_RING_MS = 150;
const MONTH_SLIDE_DISTANCE = 24;
const RING_START_SCALE = 1.12;

function useArrival(animate: boolean, duration: number, reduceMotion: boolean) {
  const [progress] = useState(() => new Animated.Value(animate && !reduceMotion ? 0 : 1));

  useEffect(() => {
    if (!animate || reduceMotion) {
      progress.setValue(1);
      return;
    }

    const animation = Animated.timing(progress, {
      toValue: 1,
      duration,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [animate, duration, progress, reduceMotion]);

  return progress;
}

interface MonthSlideProps {
  direction: number;
  reduceMotion: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/** Enter-only, so the month must be its `key`: the next tap never waits on the last one. */
export function MonthSlide({ direction, reduceMotion, style, children }: MonthSlideProps) {
  const progress = useArrival(direction !== 0, MONTH_SLIDE_MS, reduceMotion);
  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [Math.sign(direction) * MONTH_SLIDE_DISTANCE, 0],
  });

  return (
    <Animated.View style={[style, { opacity: progress, transform: [{ translateX }] }]}>
      {children}
    </Animated.View>
  );
}

export function SelectionRing({
  animate,
  reduceMotion,
}: {
  animate: boolean;
  reduceMotion: boolean;
}) {
  const progress = useArrival(animate, SELECTION_RING_MS, reduceMotion);
  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [RING_START_SCALE, 1],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.ring, { opacity: progress, transform: [{ scale }] }]}
    />
  );
}

const styles = StyleSheet.create({
  ring: {
    borderColor: colors.primary,
    borderRadius: radius.md,
    borderWidth: 2,
    bottom: -1,
    left: -1,
    position: "absolute",
    right: -1,
    top: -1,
  },
});
