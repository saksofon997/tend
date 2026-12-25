import { type StyleProp, StyleSheet, Text, type TextStyle, View } from "react-native";

/** Holds the width of its widest wording, so a changing label cannot re-wrap a row. */
export function SteadyText({
  text,
  widest,
  style,
  live = false,
}: {
  text: string;
  widest: string[];
  style: StyleProp<TextStyle>;
  live?: boolean;
}) {
  return (
    <View>
      {/* First, so the row takes its baseline from the visible wording. */}
      <Text accessibilityLiveRegion={live ? "polite" : "none"} style={[style, styles.shown]}>
        {text}
      </Text>
      {widest.map((sizer) => (
        <Text
          key={sizer}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[style, styles.sizer]}
        >
          {sizer}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sizer: {
    height: 0,
    opacity: 0,
  },
  shown: {
    textAlign: "right",
  },
});
