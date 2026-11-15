import React from "react";
import { Text, type StyleProp, type TextStyle } from "react-native";

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  format?: (n: number) => string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}

/** Final values render immediately, without a JS update loop or intermediate money amounts. */
export function AnimatedNumber({ value, decimals = 0, format, style, numberOfLines }: AnimatedNumberProps) {
  return <Text style={style} numberOfLines={numberOfLines}>{format ? format(value) : value.toFixed(decimals)}</Text>;
}
