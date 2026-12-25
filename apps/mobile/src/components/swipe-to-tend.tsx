import { colors, radius, spacing } from "@/theme";
import { HandsGivingIcon } from "@components/hands-giving-icon";
import { SWIPE_COMMIT_PX, isSwipe } from "@utils/swipe";
import { type TendAction, createSwipeMotion } from "@utils/swipeMotion";
import { createTransition } from "@utils/transition";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Animated,
  type GestureResponderEvent,
  PanResponder,
  type PanResponderGestureState,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";

export const CARD_GAP = 10;

interface SwipeToTendProps {
  onTend: TendAction;
  /** The list just put this row here, so its space opens instead of appearing. */
  arriving: boolean;
  /** Read on mount: this row's tend is still being saved, so it starts closed. */
  saving: boolean;
  /** Joins that save, or null when it has just finished. */
  onResume: () => Promise<boolean> | null;
  reducedMotion: boolean;
  /** `tend` moves the card exactly as a committed swipe does. */
  children: (tend: () => void) => ReactNode;
}

export function SwipeToTend({
  onTend,
  arriving,
  saving,
  onResume,
  reducedMotion,
  children,
}: SwipeToTendProps) {
  const { width } = useWindowDimensions();
  const latest = useRef({ onResume, onTend, reducedMotion, width });
  latest.current = { onResume, onTend, reducedMotion, width };
  const [armed, setArmed] = useState(false);
  const [resumes] = useState(saving);
  const startsClosed = arriving || resumes;
  const [foldedFrom, setFoldedFrom] = useState<number | null>(startsClosed ? 0 : null);
  const [saves, setSaves] = useState(0);

  const [{ dx, space, motion, responder }] = useState(() => {
    const dx = new Animated.Value(0);
    const space = new Animated.Value(startsClosed ? 0 : 1);
    const motion = createSwipeMotion({
      slide: createTransition(dx, 0, true),
      // Height cannot use the native driver.
      space: createTransition(space, startsClosed ? 0 : 1, false),
      width: () => latest.current.width,
      reducedMotion: () => latest.current.reducedMotion,
      onTend: (rowClosed) => latest.current.onTend(rowClosed),
      onArmed: setArmed,
      onFold: setFoldedFrom,
      onSaved: () => setSaves((count) => count + 1),
    });
    const claims = (_event: GestureResponderEvent, gesture: PanResponderGestureState) =>
      motion.canGrab() && isSwipe(gesture.dx, gesture.dy);
    const responder = PanResponder.create({
      onMoveShouldSetPanResponder: claims,
      onMoveShouldSetPanResponderCapture: claims,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => motion.grab(),
      onPanResponderMove: (_event, gesture) => motion.drag(gesture.dx),
      onPanResponderRelease: (_event, gesture) => motion.release(gesture.dx),
      onPanResponderTerminate: () => motion.settle(),
    });
    return { dx, motion, responder, space };
  });

  useLayoutEffect(() => {
    if (resumes) {
      void motion.resume(latest.current.onResume() ?? Promise.resolve(false));
    }
  }, [resumes, motion]);

  useLayoutEffect(() => {
    if (arriving) {
      motion.arrive();
    }
  }, [arriving, motion]);

  // Runs only if the row outlived its save; a row that changed group is unmounted by now.
  useLayoutEffect(() => {
    if (saves > 0) {
      motion.arrive();
    }
  }, [saves, motion]);

  useEffect(() => {
    if (reducedMotion) {
      motion.finish();
    }
  }, [reducedMotion, motion]);

  useEffect(() => () => motion.stop(), [motion]);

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
      style={
        foldedFrom === null
          ? null
          : [
              styles.folded,
              {
                height: space.interpolate({ inputRange: [0, 1], outputRange: [0, foldedFrom] }),
                marginBottom: space.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-CARD_GAP, 0],
                }),
                opacity: space,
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
        onLayout={(event) => motion.measure(event.nativeEvent.layout.height)}
        style={{
          opacity: dx.interpolate({
            extrapolate: "clamp",
            inputRange: [-width, -SWIPE_COMMIT_PX, 0, SWIPE_COMMIT_PX, width],
            outputRange: [0, 0.75, 1, 0.75, 0],
          }),
          transform: [{ translateX: dx }],
        }}
      >
        <View>{children(() => void motion.tend())}</View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  folded: {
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
