import { SECTION_MOTION } from "@utils/motion";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { Animated, Easing } from "react-native";

function ease(value: Animated.Value, toValue: number) {
  Animated.timing(value, {
    duration: SECTION_MOTION.duration,
    easing: Easing.bezier(...SECTION_MOTION.bezier),
    toValue,
    useNativeDriver: true,
  }).start();
}

/**
 * Layout takes its final shape at once and only transforms and opacity move, so the note
 * is laid out a single time and stays touchable throughout.
 */
export function useReflectionMotion({
  pageTop,
  writing,
  reduceMotion,
}: {
  pageTop: number;
  writing: boolean;
  reduceMotion: boolean;
}) {
  const offset = useRef(new Animated.Value(0)).current;
  const pageOpacity = useRef(new Animated.Value(1)).current;
  const headerOpacity = useRef(new Animated.Value(1)).current;
  const currentOffset = useRef(0);
  const previous = useRef({ pageTop, writing });

  useEffect(() => {
    const listener = offset.addListener(({ value }) => {
      currentOffset.current = value;
    });
    return () => {
      offset.removeListener(listener);
      offset.stopAnimation();
      pageOpacity.stopAnimation();
      headerOpacity.stopAnimation();
    };
  }, [offset, pageOpacity, headerOpacity]);

  useLayoutEffect(() => {
    const last = previous.current;
    previous.current = { pageTop, writing };
    if (last.writing === writing || reduceMotion) {
      return;
    }
    const start = currentOffset.current + last.pageTop - pageTop;
    currentOffset.current = start;
    offset.setValue(start);
    ease(offset, 0);
    headerOpacity.setValue(writing ? 1 : 0);
    if (!writing) {
      ease(headerOpacity, 1);
    }
  }, [pageTop, writing, reduceMotion, offset, headerOpacity]);

  useLayoutEffect(() => {
    if (reduceMotion) {
      currentOffset.current = 0;
      offset.setValue(0);
      pageOpacity.setValue(1);
      headerOpacity.setValue(1);
    }
  }, [reduceMotion, offset, pageOpacity, headerOpacity]);

  const fadeInPage = useCallback(() => {
    pageOpacity.setValue(0);
    ease(pageOpacity, 1);
  }, [pageOpacity]);

  const showPage = useCallback(() => {
    pageOpacity.setValue(1);
  }, [pageOpacity]);

  return {
    pageStyle: { opacity: pageOpacity, transform: [{ translateY: offset }] },
    headerStyle: { opacity: headerOpacity },
    fadeInPage,
    showPage,
  };
}
