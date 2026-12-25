import { spacing } from "@/theme";
import { useWindowDimensions } from "react-native";

/** Width inside a bordered card on a padded screen. */
export function useCardContentWidth() {
  const { width, fontScale } = useWindowDimensions();

  return { fontScale, width: width - spacing.lg * 4 - 2 };
}
