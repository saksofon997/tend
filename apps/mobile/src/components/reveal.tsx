import { SECTION_MOTION } from "@utils/motion";
import { revealState } from "@utils/reveal";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

interface RevealProps {
  shown: boolean;
  animate: boolean;
  /** Ease in from nothing when first mounted. */
  appear?: boolean;
  onRest?: () => void;
  children: ReactNode;
}

export function Reveal({ shown, animate, appear = false, onRest, children }: RevealProps) {
  const initial = appear ? null : shown;
  const [rest, setRest] = useState<boolean | null>(initial);
  const restRef = useRef(initial);
  const progress = useRef(new Animated.Value(initial ? 1 : 0)).current;
  const [height, setHeight] = useState<number | null>(null);
  const measured = height !== null;
  const latestOnRest = useRef(onRest);
  latestOnRest.current = onRest;

  useEffect(() => {
    if (restRef.current === shown) {
      return;
    }
    const settle = () => {
      restRef.current = shown;
      setRest(shown);
      latestOnRest.current?.();
    };
    if (!animate) {
      progress.setValue(shown ? 1 : 0);
      settle();
      return;
    }
    if (shown && !measured) {
      return;
    }
    restRef.current = null;
    setRest(null);
    // Height cannot use the native driver.
    const animation = Animated.timing(progress, {
      duration: SECTION_MOTION.duration,
      easing: Easing.bezier(...SECTION_MOTION.bezier),
      toValue: shown ? 1 : 0,
      useNativeDriver: false,
    });
    animation.start(({ finished }) => {
      if (finished) {
        settle();
      }
    });
    return () => animation.stop();
  }, [animate, measured, progress, shown]);

  const { moving, mounted, ...hiding } = revealState(shown, animate, rest);

  return (
    // Flattening these mid-toggle would re-parent a focused input and drop the keyboard.
    <Animated.View
      collapsable={false}
      {...hiding}
      style={
        moving
          ? [
              styles.moving,
              {
                height: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, height ?? 0],
                }),
                opacity: progress,
              },
            ]
          : null
      }
    >
      {mounted ? (
        <View collapsable={false} onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
          {children}
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  moving: {
    overflow: "hidden",
  },
});
