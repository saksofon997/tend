import { keyboardOverlap } from "@utils/keyboardAvoidance";
import { useCallback, useEffect, useRef, useState } from "react";
import { Keyboard, type View } from "react-native";

/**
 * Edge-to-edge Android does not resize for the keyboard. measureInWindow is no use either:
 * it leaves out the status bar, while the keyboard's screenY includes it.
 */
export function useKeyboardInset() {
  const ref = useRef<View>(null);
  const keyboardTop = useRef<number | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [inset, setInset] = useState(0);

  const measure = useCallback(() => {
    ref.current?.measure((_x, _y, _width, height, _pageX, pageY) => {
      setInset(keyboardOverlap({ y: pageY, height }, keyboardTop.current));
    });
  }, []);

  useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", (event) => {
      keyboardTop.current = event.endCoordinates.screenY;
      setKeyboardVisible(true);
      measure();
    });
    const hidden = Keyboard.addListener("keyboardDidHide", () => {
      keyboardTop.current = null;
      setKeyboardVisible(false);
      setInset(0);
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, [measure]);

  return { ref, onLayout: measure, keyboardVisible, inset };
}
