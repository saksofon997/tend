import { colors, spacing } from "@/theme";
import { keyboardAvoidingBehavior } from "@utils/keyboardAvoidance";
import { type ReactNode, type RefObject, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
} from "react-native";

interface ScreenScrollProps {
  children: ReactNode;
  keyboardShouldPersistTaps?: "always" | "never" | "handled";
  onRefresh?: () => void;
  refreshing?: boolean;
  /** Remembers the reading position, so a screen that mounts again opens where it was left. */
  scrollOffset?: RefObject<number>;
}

export function ScreenScroll({
  children,
  keyboardShouldPersistTaps,
  onRefresh,
  refreshing = false,
  scrollOffset,
}: ScreenScrollProps) {
  // Held from mount: a fresh object on a later render would move the scroll position.
  const [initialOffset] = useState(() => ({ x: 0, y: scrollOffset?.current ?? 0 }));

  return (
    <KeyboardAwareScreen>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        contentOffset={initialOffset}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        keyboardDismissMode="on-drag"
        onScroll={
          scrollOffset
            ? (event) => {
                scrollOffset.current = event.nativeEvent.contentOffset.y;
              }
            : undefined
        }
        scrollEventThrottle={16}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
    </KeyboardAwareScreen>
  );
}

export function KeyboardAwareScreen({ children }: { children: ReactNode }) {
  return (
    <KeyboardAvoidingView
      behavior={keyboardAvoidingBehavior(Platform.OS)}
      style={styles.keyboardAware}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: "transparent",
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl * 2,
  },
  keyboardAware: {
    flex: 1,
  },
});
