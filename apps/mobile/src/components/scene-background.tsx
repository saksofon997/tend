import { Image, StyleSheet, View } from "react-native";

const scenePortrait = require("../../assets/scene/tend-scene-portrait.webp");

/** Portrait parchment scene. Purely visual. */
export function SceneBackground() {
  return (
    <View
      pointerEvents="none"
      style={styles.scene}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image
        accessibilityIgnoresInvertColors
        resizeMode="cover"
        source={scenePortrait}
        style={styles.art}
      />
      <View style={styles.veil} />
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
    zIndex: 0,
  },
  /** Quiets the painting where text sits on it. Matches --tend-scene-veil. */
  veil: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(232, 221, 202, 0.72)",
  },
  art: {
    ...StyleSheet.absoluteFillObject,
    height: "100%",
    width: "100%",
  },
});
