import {
  type AppScreenKey,
  TAB_TRANSITION_BEZIER,
  TAB_TRANSITION_MS,
  getTabEntranceStart,
  getTabTransition,
} from "@/utils/tabTransition";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { Animated, Easing, StyleSheet } from "react-native";

/**
 * Mount with `key={tab}`. A fresh animated value per screen keeps the first frame hidden, and an
 * interrupted entrance leaves with its screen instead of stranding the next one half faded.
 */
export function TabScreen({
  from,
  tab,
  reducedMotion,
  children,
}: {
  from: AppScreenKey;
  tab: AppScreenKey;
  reducedMotion: boolean;
  children: ReactNode;
}) {
  const progress = useRef(
    new Animated.Value(getTabEntranceStart(from, tab, reducedMotion)),
  ).current;
  const { axis, enterOffset } = getTabTransition(from, tab);

  useLayoutEffect(() => {
    if (reducedMotion) {
      progress.setValue(1);
      return;
    }

    const entrance = Animated.timing(progress, {
      duration: TAB_TRANSITION_MS,
      easing: Easing.bezier(...TAB_TRANSITION_BEZIER),
      toValue: 1,
      useNativeDriver: true,
    });
    entrance.start();
    return () => entrance.stop();
  }, [progress, reducedMotion]);

  const offset = progress.interpolate({ inputRange: [0, 1], outputRange: [enterOffset, 0] });

  return (
    <Animated.View
      style={[
        styles.frame,
        {
          opacity: progress,
          transform: [axis === "x" ? { translateX: offset } : { translateY: offset }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: {
    flex: 1,
  },
});
