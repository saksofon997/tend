import { LIFE_AREA_ORDER } from "@/constants";
import { spacing } from "@/theme";
import { Chip } from "@components/chip";
import { lifeAreaIcon } from "@components/life-area-icon";
import { lifeAreaLabel, t } from "@i18n";
import { type LifeArea, lifeAreasInUse } from "@tend/domain";
import { revealOffset } from "@utils/revealOffset";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { type LayoutRectangle, ScrollView, StyleSheet, View } from "react-native";

interface LifeAreaFilterProps {
  items: Array<{ lifeArea: LifeArea | null }>;
  selected: LifeArea | null;
  onChange: (area: LifeArea | null) => void;
}

export function LifeAreaFilter({ items, selected, onChange }: LifeAreaFilterProps) {
  const areas = useMemo(() => lifeAreasInUse(items, LIFE_AREA_ORDER), [items]);

  const scrollRef = useRef<ScrollView>(null);
  const chipLayouts = useRef(new Map<LifeArea | null, LayoutRectangle>());
  const viewportWidth = useRef(0);
  const offset = useRef(0);
  const revealed = useRef<LifeArea | null | undefined>(undefined);

  // Only a new selection moves the row, so browsing the chips is left alone.
  const revealSelected = useCallback(() => {
    const chip = chipLayouts.current.get(selected);
    if (revealed.current === selected || !chip || viewportWidth.current === 0) {
      return;
    }
    revealed.current = selected;
    const x = revealOffset(chip, viewportWidth.current, offset.current, spacing.lg);
    if (x !== offset.current) {
      offset.current = x;
      scrollRef.current?.scrollTo({ x, animated: false });
    }
  }, [selected]);

  useEffect(() => revealSelected(), [revealSelected]);

  function trackChip(area: LifeArea | null) {
    return (event: { nativeEvent: { layout: LayoutRectangle } }) => {
      chipLayouts.current.set(area, event.nativeEvent.layout);
      revealSelected();
    };
  }

  if (areas.length < 2 && selected === null) {
    return null;
  }

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      onLayout={(event) => {
        viewportWidth.current = event.nativeEvent.layout.width;
        revealSelected();
      }}
      onScroll={(event) => {
        offset.current = event.nativeEvent.contentOffset.x;
      }}
      scrollEventThrottle={16}
      accessibilityLabel={t("filter.byArea.legend")}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}
      style={styles.row}
    >
      <View onLayout={trackChip(null)}>
        <Chip label={t("common.all")} selected={selected === null} onPress={() => onChange(null)} />
      </View>
      {areas.map((area) => (
        <View key={area} onLayout={trackChip(area)}>
          <Chip
            label={lifeAreaLabel(area)}
            Icon={lifeAreaIcon(area)}
            selected={selected === area}
            onPress={() => onChange(area)}
          />
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexGrow: 0,
    marginBottom: spacing.lg,
    marginHorizontal: -spacing.lg,
  },
  content: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
});
