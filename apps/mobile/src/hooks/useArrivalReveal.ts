import { spacing } from "@/theme";
import type { ItemResponse } from "@/types";
import {
  ARRIVAL_FADE_MS,
  ARRIVAL_HOLD_MS,
  type Arrival,
  createAnnounceOnce,
  resolveArrival,
  softenHighlight,
} from "@/utils/arrival";
import { useReduceMotion } from "@hooks/useReduceMotion";
import { t } from "@i18n";
import type { LifeArea } from "@tend/domain";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, type ScrollView, type View } from "react-native";

const SECTION_KEYS = {
  needs_attention: "sections.needsAttention",
  getting_stale: "sections.gettingStale",
  fresh: "sections.lookingGood",
} as const;

export function useArrivalReveal({
  arrival,
  filter,
  items,
  loading,
  onRevealed,
}: {
  arrival: Arrival | null;
  filter: LifeArea | null;
  items: ItemResponse[];
  loading: boolean;
  onRevealed: () => void;
}) {
  const reduceMotion = useReduceMotion();
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;
  const [revealId, setRevealId] = useState<string | null>(null);
  const [announceOnce] = useState(() =>
    createAnnounceOnce((message) => AccessibilityInfo.announceForAccessibility(message)),
  );
  const highlight = useRef(new Animated.Value(0)).current;
  const stopHighlight = useRef<(() => void) | null>(null);
  const userScrolled = useRef(false);
  const scrollRef = useRef<ScrollView>(null);
  const contentRef = useRef<View>(null);
  const cardRef = useRef<View>(null);
  const resolution = resolveArrival(arrival, { filter, items, loading });
  const kind = resolution.kind;
  const item = resolution.kind === "wait" ? null : resolution.item;

  useEffect(() => {
    if (!item || reduceMotion === null) {
      return;
    }

    if (kind === "hidden") {
      announceOnce(item.id, t("items.add.arrivedHidden", { name: item.name }));
      return;
    }

    announceOnce(
      item.id,
      t("items.add.arrived", { section: t(SECTION_KEYS[item.status]), name: item.name }),
    );
    setRevealId(item.id);
    onRevealed();
  }, [announceOnce, item, kind, onRevealed, reduceMotion]);

  useEffect(() => {
    if (!revealId) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      const content = contentRef.current;
      if (!content) {
        return;
      }

      cardRef.current?.measureLayout(content, (_x, y) => {
        if (!userScrolled.current) {
          scrollRef.current?.scrollTo({
            y: Math.max(0, y - spacing.xxxl * 3),
            animated: !reduceMotionRef.current,
          });
        }

        if (reduceMotionRef.current) {
          setRevealId(null);
          return;
        }

        stopHighlight.current = softenHighlight(
          highlight,
          Animated.sequence([
            Animated.delay(ARRIVAL_HOLD_MS),
            Animated.timing(highlight, {
              duration: ARRIVAL_FADE_MS,
              easing: Easing.bezier(0.25, 0.1, 0.25, 1),
              toValue: 0,
              useNativeDriver: true,
            }),
          ]),
          () => setRevealId(null),
        );
      });
    });

    return () => {
      cancelAnimationFrame(frame);
      stopHighlight.current?.();
      stopHighlight.current = null;
    };
  }, [highlight, revealId]);

  useEffect(() => {
    if (reduceMotion && stopHighlight.current) {
      setRevealId(null);
    }
  }, [reduceMotion]);

  return {
    cardRef,
    contentRef,
    scrollRef,
    highlight,
    revealId,
    hiddenName: kind === "hidden" ? item?.name : undefined,
    allowScroll: () => {
      userScrolled.current = false;
    },
    keepUserScroll: () => {
      userScrolled.current = true;
    },
  };
}
