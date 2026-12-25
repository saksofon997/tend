import { spacing } from "@/theme";
import { useCallback, useRef, useState } from "react";
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  View,
} from "react-native";

export function useFormScroll() {
  const scrollRef = useRef<ScrollView>(null);
  const offset = useRef(0);
  const viewport = useRef(0);
  const [heldHeight, setHeldHeight] = useState<number>();

  const scrollToError = useCallback((field: View, animated: boolean) => {
    const scrollView = scrollRef.current;
    const scrollNode = scrollView?.getNativeScrollRef();
    if (!scrollView || !scrollNode) return;

    field.measureLayout(scrollNode, (_x, y) => {
      scrollView.scrollTo({ y: Math.max(0, y - spacing.md), animated });
    });
  }, []);

  // Without this, Android pulls the trigger down when content below it shrinks at the scroll end.
  const holdPosition = useCallback(() => {
    setHeldHeight(offset.current + viewport.current);
  }, []);

  function releaseUnused(event: NativeSyntheticEvent<NativeScrollEvent>) {
    offset.current = event.nativeEvent.contentOffset.y;
    setHeldHeight((held) =>
      held === undefined ? held : Math.min(held, offset.current + viewport.current),
    );
  }

  return {
    scrollToError,
    holdPosition,
    contentStyle: heldHeight === undefined ? null : { minHeight: heldHeight },
    scrollProps: {
      ref: scrollRef,
      scrollEventThrottle: 16,
      onLayout: (event: LayoutChangeEvent) => {
        viewport.current = event.nativeEvent.layout.height;
      },
      onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        offset.current = event.nativeEvent.contentOffset.y;
      },
      onScrollEndDrag: releaseUnused,
      onMomentumScrollEnd: releaseUnused,
    },
  };
}
