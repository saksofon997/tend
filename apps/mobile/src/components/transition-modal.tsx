import { useReducedMotion } from "@/hooks/useReducedMotion";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";

export const SHEET_MOTION_MS = 200;
export const POPOVER_MOTION_MS = 120;
export const SHEET_RISE = 24;

interface TransitionModalProps {
  visible: boolean;
  variant?: "sheet" | "popover";
  onRequestClose: () => void;
  onBackdropPress?: () => void;
  onHidden?: () => void;
  overlayStyle?: StyleProp<ViewStyle>;
  surfaceStyle?: StyleProp<ViewStyle>;
  translucentBars?: boolean;
  children: ReactNode;
}

export function TransitionModal({
  visible,
  variant = "sheet",
  onRequestClose,
  onBackdropPress = onRequestClose,
  onHidden,
  overlayStyle,
  surfaceStyle,
  translucentBars = false,
  children,
}: TransitionModalProps) {
  const reducedMotion = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);
  const onHiddenRef = useRef(onHidden);
  onHiddenRef.current = onHidden;

  if (visible && !mounted) {
    setMounted(true);
  }

  const shown = visible || (mounted && !reducedMotion);
  const sheet = variant === "sheet";

  useEffect(() => {
    if (!mounted) {
      return;
    }

    function hide() {
      setMounted(false);
      onHiddenRef.current?.();
    }

    if (reducedMotion) {
      progress.setValue(visible ? 1 : 0);
      if (!visible) {
        hide();
      }
      return;
    }

    const animation = Animated.timing(progress, {
      duration: sheet ? SHEET_MOTION_MS : POPOVER_MOTION_MS,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
      toValue: visible ? 1 : 0,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished && !visible) {
        hide();
      }
    });
    return () => animation.stop();
  }, [visible, mounted, reducedMotion, sheet, progress]);

  return (
    <Modal
      animationType="none"
      navigationBarTranslucent={translucentBars}
      statusBarTranslucent={translucentBars}
      transparent
      visible={shown}
      onRequestClose={onRequestClose}
    >
      {shown ? (
        <View style={[styles.overlay, overlayStyle]}>
          <Animated.View
            style={[StyleSheet.absoluteFill, sheet ? styles.dim : null, { opacity: progress }]}
          >
            <Pressable
              accessible={false}
              importantForAccessibility="no"
              style={StyleSheet.absoluteFill}
              onPress={onBackdropPress}
            />
          </Animated.View>
          <Animated.View
            accessibilityViewIsModal
            style={[
              surfaceStyle,
              { opacity: progress },
              sheet
                ? {
                    transform: [
                      {
                        translateY: progress.interpolate({
                          inputRange: [0, 1],
                          outputRange: [SHEET_RISE, 0],
                        }),
                      },
                    ],
                  }
                : null,
            ]}
          >
            {children}
          </Animated.View>
          {visible ? null : (
            <View style={StyleSheet.absoluteFill} onStartShouldSetResponder={() => true} />
          )}
        </View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  dim: {
    backgroundColor: "rgba(63, 56, 47, 0.4)",
  },
});
