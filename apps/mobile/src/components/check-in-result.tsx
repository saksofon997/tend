import { colors, fonts, spacing } from "@/theme";
import { CheckInSkeleton } from "@components/skeleton";
import { useReducedMotion } from "@hooks/useReducedMotion";
import { checkInResultView } from "@utils/checkInResult";
import { SECTION_MOTION } from "@utils/motion";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";

interface CheckInResultProps {
  loading: boolean;
  loadingLabel: string;
  children: ReactNode;
}

export function CheckInResult({ loading, loadingLabel, children }: CheckInResultProps) {
  const reduceMotion = useReducedMotion();
  const [reservedHeight, setReservedHeight] = useState<number | null>(null);

  switch (checkInResultView(loading, Boolean(children), reservedHeight)) {
    case "skeleton":
      return <CheckInSkeleton label={loadingLabel} />;
    case "reserved":
      return (
        <View
          accessible
          accessibilityLabel={loadingLabel}
          accessibilityRole="progressbar"
          style={{ minHeight: reservedHeight ?? 0 }}
        >
          <Text style={styles.loading}>{loadingLabel}</Text>
        </View>
      );
    case "result":
      return (
        <FadeIn animate={!reduceMotion}>
          <View onLayout={(event) => setReservedHeight(event.nativeEvent.layout.height)}>
            {children}
          </View>
        </FadeIn>
      );
    default:
      return null;
  }
}

function FadeIn({ animate, children }: { animate: boolean; children: ReactNode }) {
  const opacity = useRef(new Animated.Value(animate ? 0 : 1)).current;

  useEffect(() => {
    if (!animate) {
      opacity.setValue(1);
      return;
    }
    const animation = Animated.timing(opacity, {
      duration: SECTION_MOTION.duration,
      easing: Easing.bezier(...SECTION_MOTION.bezier),
      toValue: 1,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [animate, opacity]);

  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  loading: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    paddingVertical: spacing.lg,
    textAlign: "center",
  },
});
