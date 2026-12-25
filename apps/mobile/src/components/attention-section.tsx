import { colors, fonts, radius, spacing } from "@/theme";
import type { ItemResponse } from "@/types";
import { ItemCard } from "@components/item-card";
import { Reveal } from "@components/reveal";
import { usePresence } from "@hooks/usePresence";
import { SECTION_MOTION } from "@utils/motion";
import { ChevronDown } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";

const ROW_GAP = 10;

interface AttentionSectionProps {
  title: string;
  open: boolean;
  onToggle: () => void;
  items: ItemResponse[];
  filterKey: string | null;
  reduceMotion: boolean;
  onOpen: (item: ItemResponse) => void;
  onTend: (id: string) => Promise<boolean>;
  pendingTends: ReadonlySet<string>;
}

export function AttentionSection({
  title,
  open: requestedOpen,
  onToggle,
  items,
  filterKey,
  reduceMotion,
  onOpen,
  onTend,
  pendingTends,
}: AttentionSectionProps) {
  const empty = items.length === 0;
  // An emptied section keeps its last state while it closes.
  const lastOpen = useRef(requestedOpen);
  if (!empty) {
    lastOpen.current = requestedOpen;
  }
  const open = lastOpen.current;
  const { entries, eased, settle } = usePresence(items, filterKey, {
    reduceMotion,
    rowsVisible: open,
  });
  const turn = useRef(new Animated.Value(open ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      turn.setValue(open ? 1 : 0);
      return;
    }
    const animation = Animated.timing(turn, {
      duration: SECTION_MOTION.duration,
      easing: Easing.bezier(...SECTION_MOTION.bezier),
      toValue: open ? 1 : 0,
      // Shares the JS clock with the height it turns alongside.
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [open, reduceMotion, turn]);

  return (
    <Reveal shown={!empty} animate={eased}>
      <View style={styles.section}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          style={styles.header}
          onPress={onToggle}
        >
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.count}>{entries.filter((entry) => !entry.leaving).length}</Text>
          <Animated.View
            style={[
              styles.chevron,
              {
                transform: [
                  {
                    rotate: turn.interpolate({
                      inputRange: [0, 1],
                      outputRange: ["0deg", "180deg"],
                    }),
                  },
                ],
              },
            ]}
          >
            <ChevronDown size={16} color={colors.textMuted} />
          </Animated.View>
        </Pressable>
        <Reveal shown={open} animate={!reduceMotion}>
          <View style={styles.list}>
            {entries.map(({ value: item, leaving, appear }) => (
              <Reveal
                key={item.id}
                shown={!leaving}
                appear={appear}
                animate={eased}
                onRest={() => settle(item.id)}
              >
                <View style={styles.row}>
                  <ItemCard
                    item={item}
                    pending={pendingTends.has(item.id)}
                    onOpen={() => onOpen(item)}
                    onTend={() => onTend(item.id)}
                  />
                </View>
              </Reveal>
            ))}
          </View>
        </Reveal>
      </View>
    </Reveal>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.lg,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.xs,
    minHeight: 44,
  },
  title: {
    color: colors.text,
    flexShrink: 1,
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 28,
  },
  count: {
    backgroundColor: colors.card,
    borderRadius: radius.round,
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    overflow: "hidden",
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  chevron: {
    marginLeft: "auto",
  },
  // Each row carries its own gap so that it closes together with the row.
  list: {
    marginBottom: -ROW_GAP,
  },
  row: {
    paddingBottom: ROW_GAP,
  },
});
