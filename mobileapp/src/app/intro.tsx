import React, { useRef, useState } from "react";
import type { ScrollViewInstance } from "react-native";
import { Pressable, ScrollView, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import Animated, { useAnimatedStyle, useReducedMotion, withTiming } from "react-native-reanimated";

import { Text } from "@/components/ui/text";
import { Illustration, type Scene } from "@/components/illustrations";
import { usePalette } from "@/hooks/use-palette";
import { fonts, space } from "@/lib/theme";
import { useOnboardingStore } from "@/stores/onboarding-store";

const SLIDES: { scene: Scene; title: string; body: string }[] = [
  {
    scene: "ring",
    title: "Your whole gym,\nin one place",
    body: "Members, plans, classes and staff — run the day from your phone without spreadsheets.",
  },
  {
    scene: "coins",
    title: "Payments that\ncount themselves",
    body: "Card, cash or transfer. Receipts are checked for you, and nothing gets charged twice.",
  },
  {
    scene: "orbit",
    title: "Members who\nkeep coming back",
    body: "Booking, reminders and a membership pass in their pocket — so your regulars stay regular.",
  },
];

/** Page dot that stretches into a pill for the current slide. */
function Dot({ active, color, muted }: { active: boolean; color: string; muted: string }) {
  const reduce = useReducedMotion();
  const style = useAnimatedStyle(() => ({
    width: reduce ? (active ? 22 : 6) : withTiming(active ? 22 : 6, { duration: 220 }),
    backgroundColor: active ? color : muted,
  }));
  return <Animated.View style={[{ height: 6, borderRadius: 3 }, style]} />;
}

/**
 * First-run onboarding: three slides, each a bold illustration over a short
 * title and one line of copy. Skip is always available; the last slide's
 * button leads to the welcome screen (log in / sign up). Shown once.
 */
export default function OnboardingScreen() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const markSeen = useOnboardingStore((s) => s.markSeen);
  const scroller = useRef<ScrollViewInstance>(null);
  const [index, setIndex] = useState(0);
  const last = index === SLIDES.length - 1;
  const artHeight = Math.min(Math.round(height * 0.5), 440);

  const finish = () => {
    markSeen();
    router.replace("/");
  };

  const next = () => {
    if (last) return finish();
    scroller.current?.scrollTo({ x: width * (index + 1), animated: true });
    setIndex(index + 1);
  };

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        scrollEventThrottle={16}
        accessibilityRole="adjustable"
        accessibilityLabel={`Slide ${index + 1} of ${SLIDES.length}`}
      >
        {SLIDES.map((slide) => (
          <View key={slide.scene} style={{ width }}>
            <View className="overflow-hidden" style={{ marginTop: insets.top + 8, marginHorizontal: 12, borderRadius: 32 }}>
              <Illustration scene={slide.scene} fadeTo={p.background} height={artHeight} />
            </View>
            <View style={{ paddingHorizontal: space.gutter + 4, paddingTop: 24 }}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={1.15} style={{ fontFamily: fonts.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.7 }} className="text-foreground">
                {slide.title}
              </Text>
              <Text type="body" className="mt-3 text-muted" style={{ lineHeight: 22, maxWidth: 340 }}>
                {slide.body}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={{ paddingHorizontal: space.gutter + 4, paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
        <View className="mb-6 flex-row gap-1.5" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {SLIDES.map((s, i) => <Dot key={s.scene} active={i === index} color={p.foreground} muted={p.separator} />)}
        </View>
        {last ? (
          <Pressable onPress={finish} accessibilityRole="button" className="min-h-[48px] items-center justify-center rounded-full active:opacity-85" style={{ backgroundColor: p.ink }}>
            <Text type="body" weight="semibold" style={{ color: p.inkForeground }}>Get started</Text>
          </Pressable>
        ) : (
          <View className="flex-row items-center justify-between">
            <Pressable onPress={finish} accessibilityRole="button" hitSlop={10} className="min-h-11 flex-row items-center gap-1 px-1 active:opacity-60">
              <Text type="body-sm" weight="medium" className="text-foreground">Skip</Text>
              <Ionicons name="chevron-forward" size={14} color={p.foreground} />
            </Pressable>
            <Pressable onPress={next} accessibilityRole="button" className="min-h-[44px] min-w-[104px] items-center justify-center rounded-full px-6 active:opacity-85" style={{ backgroundColor: p.ink }}>
              <Text type="body-sm" weight="semibold" style={{ color: p.inkForeground }}>Next</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}
