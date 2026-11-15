import React, { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import Animated, { Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from "react-native-reanimated";
import { Text } from "@/components/ui/text";
import { HeroArt } from "@/components/summary-card";
import { fonts, summaryPalette } from "@/lib/theme";

/**
 * In-app splash. Picks up exactly where the native splash leaves off (same
 * deep green, same lime "a"), then the wordmark rises in, holds briefly and
 * the whole layer fades away to reveal onboarding, welcome or the dashboard
 * already rendered beneath it. Reduced motion: a short plain fade.
 */
export function BrandSplash() {
  const reduce = useReducedMotion();
  const [gone, setGone] = useState(false);
  const layer = useSharedValue(1);
  const mark = useSharedValue(reduce ? 1 : 0.86);
  const word = useSharedValue(0);

  useEffect(() => {
    const done = () => setGone(true);
    if (reduce) {
      word.value = 1;
      layer.value = withDelay(500, withTiming(0, { duration: 200 }, (f) => { if (f) runOnJS(done)(); }));
      return;
    }
    mark.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.back(1.6)) });
    word.value = withDelay(180, withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) }));
    layer.value = withSequence(
      withDelay(1000, withTiming(0, { duration: 320, easing: Easing.in(Easing.quad) }, (f) => { if (f) runOnJS(done)(); })),
    );
  }, [reduce, layer, mark, word]);

  const layerStyle = useAnimatedStyle(() => ({ opacity: layer.value }));
  const markStyle = useAnimatedStyle(() => ({ transform: [{ scale: mark.value }] }));
  const wordStyle = useAnimatedStyle(() => ({ opacity: word.value, transform: [{ translateY: (1 - word.value) * 10 }] }));

  if (gone) return null;

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { backgroundColor: summaryPalette.background, zIndex: 1000, alignItems: "center", justifyContent: "center" }, layerStyle]}
    >
      <HeroArt />
      <Animated.View style={[{ width: 96, height: 96, borderRadius: 48, backgroundColor: summaryPalette.accent, alignItems: "center", justifyContent: "center" }, markStyle]}>
        <Text maxFontSizeMultiplier={1} style={{ fontFamily: fonts.bold, fontSize: 58, lineHeight: 66, color: "#0f1412" }}>a</Text>
      </Animated.View>
      <Animated.View style={[{ alignItems: "center", marginTop: 18 }, wordStyle]}>
        <Text maxFontSizeMultiplier={1} style={{ fontFamily: fonts.bold, fontSize: 28, letterSpacing: -0.6, color: summaryPalette.foreground }}>acron</Text>
        <Text maxFontSizeMultiplier={1} style={{ fontFamily: fonts.medium, fontSize: 13, color: summaryPalette.muted, marginTop: 4 }}>Run your gym. Not the paperwork.</Text>
      </Animated.View>
    </Animated.View>
  );
}
