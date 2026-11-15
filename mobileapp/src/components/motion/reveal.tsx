import React from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { FadeIn, useReducedMotion } from "react-native-reanimated";

export function Reveal({ children, style }: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const reduceMotion = useReducedMotion();
  return <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(140)} style={style}>{children}</Animated.View>;
}

/** Keep call sites stable while showing every section immediately. */
export function Stagger({ children, style }: {
  children: React.ReactNode;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={style}>{children}</View>;
}
