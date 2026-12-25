import { colors, fonts } from "@/theme";
import { focusAfterContentChange } from "@utils/accessibilityFocus";
import { useEffect, useRef } from "react";
import { StyleSheet, Text } from "react-native";

/** Title of a page opened from a menu. Takes screen-reader focus when the page opens. */
export function PageHeading({ title }: { title: string }) {
  const heading = useRef<Text>(null);

  useEffect(() => focusAfterContentChange(() => heading.current), []);

  return (
    <Text ref={heading} accessibilityRole="header" style={styles.title}>
      {title}
    </Text>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 38,
  },
});
