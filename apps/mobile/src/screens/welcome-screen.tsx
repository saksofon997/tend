import { SceneBackground } from "@/components/scene-background";
import { colors, fonts, radius, spacing } from "@/theme";
import {
  AUTO_ADVANCE_MS,
  INITIAL_CAROUSEL_STATE,
  accessibilityActionStep,
  carouselReducer,
  shouldAutoAdvance,
  slideImageHeight,
} from "@/utils/welcomeCarousel";
import { LanguageSwitch } from "@components/language-switch";
import { PrimaryButton } from "@components/primary-button";
import { type Locale, t } from "@i18n";
import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react-native";
import { useEffect, useReducer, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Image,
  type ImageSourcePropType,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export interface WelcomeSlide {
  key: string;
  image: ImageSourcePropType;
  title: string;
  description: string;
}

interface WelcomeScreenProps {
  locale: Locale;
  slides: readonly WelcomeSlide[];
  onCreateAccount: () => void;
  onLocaleChange: (locale: Locale) => void;
  onSignIn: () => void;
}

function useAccessibilityFlag(
  read: () => Promise<boolean>,
  event: "reduceMotionChanged" | "screenReaderChanged",
) {
  const [enabled, setEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    read().then((value) => {
      if (mounted) {
        setEnabled(value);
      }
    });
    const subscription = AccessibilityInfo.addEventListener(event, setEnabled);

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, [read, event]);

  return enabled;
}

const readReduceMotion = () => AccessibilityInfo.isReduceMotionEnabled();
const readScreenReader = () => AccessibilityInfo.isScreenReaderEnabled();

export function WelcomeScreen({
  locale,
  slides,
  onCreateAccount,
  onLocaleChange,
  onSignIn,
}: WelcomeScreenProps) {
  const [{ index, visitorTookOver }, dispatch] = useReducer(
    carouselReducer,
    INITIAL_CAROUSEL_STATE,
  );
  const reduceMotion = useAccessibilityFlag(readReduceMotion, "reduceMotionChanged");
  const screenReader = useAccessibilityFlag(readScreenReader, "screenReaderChanged");
  const carouselRef = useRef<ScrollView>(null);
  const dragging = useRef(false);
  const { fontScale, height, width } = useWindowDimensions();
  const slideWidth = Math.max(1, width);
  const imageWidth = Math.min(width - spacing.md * 2, 430);
  const imageHeight = slideImageHeight({ imageWidth, windowHeight: height, fontScale });
  const count = slides.length;
  const autoAdvance = shouldAutoAdvance({ visitorTookOver, reduceMotion, screenReader });
  const position = t("auth.splash.position", { current: index + 1, total: count });

  useEffect(() => {
    if (!autoAdvance) {
      return;
    }

    const intervalId = setInterval(() => dispatch({ type: "autoAdvance", count }), AUTO_ADVANCE_MS);

    return () => clearInterval(intervalId);
  }, [autoAdvance, count]);

  useEffect(() => {
    carouselRef.current?.scrollTo({ x: index * slideWidth, animated: reduceMotion === false });
  }, [index, slideWidth, reduceMotion]);

  function showSlide(nextIndex: number) {
    const slide = slides[nextIndex];

    if (!slide || nextIndex === index) {
      dispatch({ type: "interact" });
      return;
    }

    dispatch({ type: "goTo", index: nextIndex, count });
    AccessibilityInfo.announceForAccessibility(
      `${t("auth.splash.position", { current: nextIndex + 1, total: count })}. ${slide.title}`,
    );
  }

  function handleSwipeEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (!dragging.current) {
      return;
    }

    dragging.current = false;
    showSlide(Math.round(event.nativeEvent.contentOffset.x / slideWidth));
  }

  return (
    <SafeAreaView style={styles.screen}>
      <SceneBackground />
      <ScrollView
        contentContainerStyle={styles.middle}
        onTouchStart={() => dispatch({ type: "interact" })}
        persistentScrollbar
        style={styles.middleScroll}
      >
        <View style={styles.header}>
          <Image
            accessibilityLabel={t("app.logo")}
            resizeMode="contain"
            source={require("../../assets/tend-logo.png")}
            style={styles.logo}
          />
          <LanguageSwitch compact locale={locale} onLocaleChange={onLocaleChange} />
        </View>
        <View style={styles.stage}>
          <ScrollView
            ref={carouselRef}
            horizontal
            pagingEnabled
            bounces={false}
            decelerationRate="fast"
            showsHorizontalScrollIndicator={false}
            onScrollBeginDrag={() => {
              dragging.current = true;
              dispatch({ type: "interact" });
            }}
            onMomentumScrollEnd={handleSwipeEnd}
            style={styles.carousel}
          >
            {slides.map((slide, slideIndex) => (
              <View
                key={slide.key}
                accessibilityElementsHidden={slideIndex !== index}
                importantForAccessibility={slideIndex === index ? "auto" : "no-hide-descendants"}
                style={[styles.slide, { width: slideWidth }]}
              >
                <Image
                  resizeMode="contain"
                  source={slide.image}
                  style={[styles.image, { height: imageHeight, width: imageWidth }]}
                />
                <Text accessibilityRole="header" style={styles.title}>
                  {slide.title}
                </Text>
                <Text style={styles.description}>{slide.description}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.pager}>
          <PagerButton
            disabled={index === 0}
            icon={ChevronLeft}
            label={t("auth.splash.previous")}
            onPress={() => showSlide(index - 1)}
          />
          <View
            accessible
            accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
            accessibilityLabel={t("auth.splash.carousel")}
            accessibilityRole="adjustable"
            accessibilityValue={{ text: position }}
            onAccessibilityAction={(event) => {
              const step = accessibilityActionStep(event.nativeEvent.actionName);
              showSlide(Math.min(count - 1, Math.max(0, index + step)));
            }}
            style={styles.dots}
          >
            {slides.map((slide, slideIndex) => (
              <View
                key={slide.key}
                style={[styles.dot, slideIndex === index ? styles.dotActive : null]}
              />
            ))}
          </View>
          <PagerButton
            disabled={index === count - 1}
            icon={ChevronRight}
            label={t("auth.splash.next")}
            onPress={() => showSlide(index + 1)}
          />
        </View>
        <PrimaryButton label={t("auth.signIn.button")} onPress={onSignIn} />
        <Pressable accessibilityRole="button" style={styles.textButton} onPress={onCreateAccount}>
          <Text style={styles.textButtonLabel}>{t("auth.createAccount.button")}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function PagerButton({
  disabled,
  icon: Icon,
  label,
  onPress,
}: {
  disabled: boolean;
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.pagerButton, disabled ? styles.pagerButtonDisabled : null]}
    >
      <Icon color={colors.primary} size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.bg,
    flex: 1,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  logo: {
    flexShrink: 1,
    height: 38,
    width: 132,
  },
  middleScroll: {
    flex: 1,
  },
  middle: {
    flexGrow: 1,
  },
  stage: {
    flexGrow: 1,
    justifyContent: "center",
    paddingVertical: spacing.md,
  },
  carousel: {
    flexGrow: 0,
  },
  slide: {
    alignItems: "center",
    paddingHorizontal: spacing.md,
  },
  image: {
    borderRadius: radius.md,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 25,
    lineHeight: 31,
    marginTop: spacing.md,
    textAlign: "center",
    width: "100%",
  },
  description: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    marginTop: spacing.sm,
    textAlign: "center",
    width: "100%",
  },
  footer: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xs,
  },
  pager: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.md,
  },
  pagerButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    minWidth: 44,
  },
  pagerButtonDisabled: {
    opacity: 0.35,
  },
  dots: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    minHeight: 44,
  },
  dot: {
    backgroundColor: colors.border,
    borderRadius: radius.round,
    height: 7,
    width: 7,
  },
  dotActive: {
    backgroundColor: colors.primary,
    width: 22,
  },
  textButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  textButtonLabel: {
    color: colors.primary,
    fontFamily: fonts.bodySemibold,
    fontSize: 15,
  },
});
