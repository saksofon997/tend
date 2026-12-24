import { colors, radius, spacing } from "@/theme";
import { HandsGivingIcon } from "@components/hands-giving-icon";
import { SWIPE_COMMIT_PX, commitsSwipe, isSwipe } from "@utils/swipe";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  PanResponder,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";

interface SwipeToTendProps {
  /** Resolves to whether it saved; the card comes back when it did not. */
  onTend: () => Promise<boolean>;
  children: ReactNode;
}

function run(animation: Animated.CompositeAnimation) {
  return new Promise<void>((resolve) => animation.start(() => resolve()));
}

export function SwipeToTend({ onTend, children }: SwipeToTendProps) {
  const { width } = useWindowDimensions();
  const dx = useRef(new Animated.Value(0)).current;
  const collapse = useRef(new Animated.Value(1)).current;
  const height = useRef(0);
  const busy = useRef(false);
  const reduceMotion = useRef(false);
  const mounted = useRef(true);
  const latest = useRef({ onTend, width });
  latest.current = { onTend, width };
  const [armed, setArmed] = useState(false);
  const [closingFrom, setClosingFrom] = useState<number | null>(null);

  useEffect(() => {
    mounted.current = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      reduceMotion.current = enabled;
    });
    return () => {
      mounted.current = false;
    };
  }, []);

  const responder = useMemo(() => {
    function springBack() {
      setArmed(false);
      Animated.spring(dx, { bounciness: 0, toValue: 0, useNativeDriver: true }).start();
    }

    async function commit(direction: number) {
      busy.current = true;
      const duration = reduceMotion.current ? 0 : 220;
      await run(
        Animated.timing(dx, {
          duration,
          easing: Easing.out(Easing.quad),
          toValue: direction * latest.current.width,
          useNativeDriver: true,
        }),
      );
      setClosingFrom(height.current);
      // Height cannot use the native driver.
      await run(Animated.timing(collapse, { duration, toValue: 0, useNativeDriver: false }));
      await latest.current.onTend();
      busy.current = false;
      if (mounted.current) {
        dx.setValue(0);
        collapse.setValue(1);
        setArmed(false);
        setClosingFrom(null);
      }
    }

    return PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gesture) =>
        !busy.current && isSwipe(gesture.dx, gesture.dy),
      onMoveShouldSetPanResponderCapture: (_event, gesture) =>
        !busy.current && isSwipe(gesture.dx, gesture.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_event, gesture) => {
        dx.setValue(gesture.dx);
        setArmed(commitsSwipe(gesture.dx));
      },
      onPanResponderRelease: (_event, gesture) => {
        if (commitsSwipe(gesture.dx)) {
          void commit(Math.sign(gesture.dx));
        } else {
          springBack();
        }
      },
      onPanResponderTerminate: springBack,
    });
  }, [collapse, dx]);

  const iconFor = (direction: 1 | -1) => {
    const reached = direction * SWIPE_COMMIT_PX;
    const inputRange = direction === 1 ? [0, reached] : [reached, 0];
    const outputRange = (rest: number, end: number) =>
      direction === 1 ? [rest, end] : [end, rest];
    return {
      opacity: dx.interpolate({
        extrapolate: "clamp",
        inputRange,
        outputRange: outputRange(0, 1),
      }),
      transform: [
        {
          scale: dx.interpolate({
            extrapolate: "clamp",
            inputRange,
            outputRange: outputRange(0.7, 1.2),
          }),
        },
      ],
    };
  };
  const ink = armed ? colors.inverse : colors.primary;

  return (
    <Animated.View
      onLayout={(event) => {
        if (closingFrom === null) {
          height.current = event.nativeEvent.layout.height;
        }
      }}
      style={
        closingFrom === null
          ? null
          : [
              styles.closing,
              {
                height: collapse.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, closingFrom],
                }),
                opacity: collapse,
              },
            ]
      }
    >
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={[
          styles.underlay,
          armed ? styles.underlayArmed : null,
          {
            opacity: dx.interpolate({
              extrapolate: "clamp",
              inputRange: [-12, 0, 12],
              outputRange: [1, 0, 1],
            }),
          },
        ]}
      >
        <Animated.View style={iconFor(1)}>
          <HandsGivingIcon size={26} color={ink} />
        </Animated.View>
        <Animated.View style={iconFor(-1)}>
          <HandsGivingIcon size={26} color={ink} />
        </Animated.View>
      </Animated.View>
      <Animated.View
        {...responder.panHandlers}
        style={{
          opacity: dx.interpolate({
            extrapolate: "clamp",
            inputRange: [-width, -SWIPE_COMMIT_PX, 0, SWIPE_COMMIT_PX, width],
            outputRange: [0, 0.75, 1, 0.75, 0],
          }),
          transform: [{ translateX: dx }],
        }}
      >
        <View>{children}</View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  closing: {
    overflow: "hidden",
  },
  underlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    backgroundColor: colors.primaryMuted,
    borderRadius: radius.lg,
    flexDirection: "row",
    justifyContent: "space-between",
    margin: 1,
    paddingHorizontal: spacing.xxl,
  },
  underlayArmed: {
    backgroundColor: colors.primary,
  },
});
