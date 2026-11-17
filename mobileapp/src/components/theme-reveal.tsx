import React, { useEffect } from "react";
import { StyleSheet, View, useColorScheme, useWindowDimensions } from "react-native";
import Animated, { Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { palette } from "@/lib/theme";
import { useThemeStore } from "@/stores/theme-store";

/**
 * Theme change as a wave of light: from the tap point, a soft glowing ring
 * races out with the new theme's colour filling in behind it. When it covers
 * the screen the theme switches underneath, then the overlay fades away to
 * reveal the app already in its new colours. Reduced motion: a short fade.
 */
export function ThemeReveal() {
  const reveal = useThemeStore((s) => s.reveal);
  const setMode = useThemeStore((s) => s.setMode);
  const clearReveal = useThemeStore((s) => s.clearReveal);
  const isDark = useColorScheme() === "dark";
  const { width, height } = useWindowDimensions();
  const reduce = useReducedMotion();

  const scale = useSharedValue(0);
  const ring = useSharedValue(0);
  const opacity = useSharedValue(0);

  // Radius that reaches the farthest corner from the tap point.
  const x = reveal?.x ?? width / 2;
  const y = reveal?.y ?? height / 2;
  const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  const toDark = reveal?.toDark ?? !isDark;
  const fill = toDark ? palette.dark.background : palette.light.background;
  const glow = toDark ? "rgba(163,118,237,0.5)" : "rgba(255,255,255,0.9)";

  useEffect(() => {
    if (!reveal) return;
    const apply = () => setMode(reveal.mode);
    const done = () => clearReveal();
    // Already in the target scheme (e.g. "system" resolving to the same one): just apply.
    if (reveal.toDark !== null && reveal.toDark === isDark) {
      apply();
      done();
      return;
    }
    if (reduce) {
      opacity.value = withSequence(
        withTiming(1, { duration: 140 }, (f) => { if (f) runOnJS(apply)(); }),
        withTiming(0, { duration: 220 }, (f) => { if (f) runOnJS(done)(); }),
      );
      scale.value = 1;
      return;
    }
    opacity.value = 1;
    ring.value = 0;
    scale.value = 0;
    ring.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) });
    scale.value = withTiming(1, { duration: 620, easing: Easing.inOut(Easing.cubic) }, (f) => {
      if (!f) return;
      runOnJS(apply)();
      opacity.value = withTiming(0, { duration: 320, easing: Easing.out(Easing.quad) }, (g) => { if (g) runOnJS(done)(); });
    });
    // Only re-run for a new request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal]);

  const fillStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.05 + ring.value * 1.05 }],
    opacity: 1 - ring.value * 0.85,
  }));
  const layerStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  if (!reveal) return null;

  const size = radius * 2;
  const circle = { position: "absolute" as const, left: x - radius, top: y - radius, width: size, height: size, borderRadius: radius };

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 2000 }, layerStyle]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {reduce ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: fill }]} />
      ) : (
        <>
          <Animated.View style={[circle, { backgroundColor: fill }, fillStyle]} />
          <Animated.View style={[circle, { borderWidth: 26, borderColor: glow, shadowColor: glow, shadowOpacity: 1, shadowRadius: 30 }, ringStyle]} />
        </>
      )}
    </Animated.View>
  );
}
