import { type AppScreenKey, getTabTransitionTarget } from "@/utils/tabTransition";
import { useReduceMotion } from "@hooks/useReduceMotion";
import { type ReactNode, useEffect, useRef } from "react";
import { Animated, type StyleProp, type ViewStyle } from "react-native";

export function AnimatedTabScreen({
  activeTab,
  children,
  style,
}: {
  activeTab: AppScreenKey;
  children: (tab: AppScreenKey) => ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const reduceMotion = useReduceMotion();
  const previousTab = useRef(activeTab);
  const opacity = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const from = previousTab.current;
    previousTab.current = activeTab;

    if (reduceMotion !== false) {
      opacity.stopAnimation();
      translateX.stopAnimation();
      translateY.stopAnimation();
      opacity.setValue(1);
      translateX.setValue(0);
      translateY.setValue(0);
      return;
    }

    if (activeTab === from) {
      return;
    }

    const transition = getTabTransitionTarget(from, activeTab);
    const translate = transition.axis === "x" ? translateX : translateY;
    const idleTranslate = transition.axis === "x" ? translateY : translateX;

    opacity.stopAnimation();
    translateX.stopAnimation();
    translateY.stopAnimation();
    idleTranslate.setValue(0);
    translate.setValue(transition.enterOffset);
    opacity.setValue(0);

    Animated.parallel([
      Animated.timing(opacity, {
        duration: 180,
        toValue: 1,
        useNativeDriver: true,
      }),
      Animated.timing(translate, {
        duration: 180,
        toValue: 0,
        useNativeDriver: true,
      }),
    ]).start();
  }, [activeTab, reduceMotion, opacity, translateX, translateY]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity,
          transform: [{ translateX }, { translateY }],
        },
      ]}
    >
      {children(activeTab)}
    </Animated.View>
  );
}
