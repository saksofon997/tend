import type { ItemResponse, ReminderResponse } from "@/types";
import type { LifeArea } from "@tend/domain";
import { useCallback, useEffect, useRef, useState } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollView } from "react-native";

export type HomeSection = "needsAttention" | "gettingStale" | "lookingGood";

export interface HomeMemory {
  lifeAreaFilter: LifeArea | null;
  sections: Partial<Record<HomeSection, { open: boolean; whenDefault: boolean }>>;
  scrollY: number;
  items: ItemResponse[] | null;
  highlight: ReminderResponse | null;
  swipeHintVisible: boolean;
}

export function createHomeMemory(): HomeMemory {
  return {
    lifeAreaFilter: null,
    sections: {},
    scrollY: 0,
    items: null,
    highlight: null,
    swipeHintVisible: false,
  };
}

export function useHomeSections(memory: HomeMemory, defaults: Record<HomeSection, boolean>) {
  const [sections, setSections] = useState(memory.sections);

  // A manual choice lasts only while the section's default stays the same.
  useEffect(() => {
    setSections((current) => {
      const entries = Object.entries(current);
      const kept = entries.filter(
        ([section, choice]) => choice.whenDefault === defaults[section as HomeSection],
      );
      if (kept.length === entries.length) {
        return current;
      }
      memory.sections = Object.fromEntries(kept);
      return memory.sections;
    });
  }, [defaults, memory]);

  const isOpen = (section: HomeSection) => {
    const choice = sections[section];
    return choice?.whenDefault === defaults[section] ? choice.open : defaults[section];
  };

  const toggle = (section: HomeSection) => {
    memory.sections = {
      ...sections,
      [section]: { open: !isOpen(section), whenDefault: defaults[section] },
    };
    setSections(memory.sections);
  };

  return { isOpen, toggle };
}

export function useHomeScroll(memory: HomeMemory, contentReady: boolean) {
  const scrollRef = useRef<ScrollView>(null);
  const pendingScrollY = useRef(memory.scrollY);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      memory.scrollY = event.nativeEvent.contentOffset.y;
    },
    [memory],
  );

  const onScrollBeginDrag = useCallback(() => {
    pendingScrollY.current = 0;
  }, []);

  // The saved offset only fits once the items, not their skeleton, have been laid out.
  const onContentSizeChange = useCallback(() => {
    if (contentReady && pendingScrollY.current > 0) {
      scrollRef.current?.scrollTo({ y: pendingScrollY.current, animated: false });
      pendingScrollY.current = 0;
    }
  }, [contentReady]);

  return { scrollRef, scrollHandlers: { onContentSizeChange, onScroll, onScrollBeginDrag } };
}
