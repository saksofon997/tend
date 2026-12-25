import { spacing } from "@/theme";
import type { ItemResponse } from "@/types";
import { ItemCard } from "@components/item-card";
import { SwipeHint } from "@components/swipe-hint";
import { Fragment } from "react";
import { StyleSheet, View } from "react-native";

interface ItemCardListProps {
  items: ItemResponse[];
  /** Explains the swipe under the first card. */
  showSwipeHint: boolean;
  onOpen: (item: ItemResponse) => void;
  onTend: (id: string) => Promise<boolean>;
}

export function ItemCardList({ items, showSwipeHint, onOpen, onTend }: ItemCardListProps) {
  return (
    <View style={styles.list}>
      {items.map((item, index) => (
        <Fragment key={item.id}>
          <ItemCard item={item} onOpen={() => onOpen(item)} onTend={() => onTend(item.id)} />
          {showSwipeHint && index === 0 ? <SwipeHint /> : null}
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm + 2,
  },
});
