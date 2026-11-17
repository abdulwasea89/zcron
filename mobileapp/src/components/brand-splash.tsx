import React, { useEffect, useState } from "react";
import { StyleSheet, useColorScheme } from "react-native";
import Animated, { Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { AppMark } from "@/components/app-mark";
import { getPalette } from "@/lib/theme";

/**
 * In-app splash. Picks up exactly where the native splash leaves off — the
 * same app icon, same size, on the same flat background — settles for a
 * moment, then fades away to reveal the first screen already rendered
 * beneath it. No gradient, no text. Reduced motion: a short plain fade.
 */
export function BrandSplash() {
  const isDark = useColorScheme() === "dark";
  const background = getPalette(isDark).background;
  const reduce = useReducedMotion();
  const [gone, setGone] = useState(false);
  const layer = useSharedValue(1);
  const mark = useSharedValue(1);

  useEffect(() => {
    const done = () => setGone(true);
    if (reduce) {
      layer.value = withDelay(400, withTiming(0, { duration: 200 }, (f) => { if (f) runOnJS(done)(); }));
      return;
    }
    // A slight lift of the icon as the layer dissolves — calm, not bouncy.
    mark.value = withDelay(650, withTiming(1.06, { duration: 320, easing: Easing.out(Easing.quad) }));
    layer.value = withDelay(650, withTiming(0, { duration: 320, easing: Easing.out(Easing.quad) }, (f) => { if (f) runOnJS(done)(); }));
  }, [reduce, layer, mark]);

  const layerStyle = useAnimatedStyle(() => ({ opacity: layer.value }));
  const markStyle = useAnimatedStyle(() => ({ transform: [{ scale: mark.value }] }));

  if (gone) return null;

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { backgroundColor: background, zIndex: 1000, alignItems: "center", justifyContent: "center" }, layerStyle]}
    >
      <Animated.View style={markStyle}>
        <AppMark size={96} />
      </Animated.View>
    </Animated.View>
  );
}
