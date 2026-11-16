import React, { forwardRef, useState } from "react";
import type { TextInputInstance } from "react-native";
import { StyleSheet, Text, TextInput, View, useColorScheme } from "react-native";
import type { TextInputProps } from "react-native";

import { fonts, getPalette, getTone, radius } from "@/lib/theme";

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
}

/*
  Filled, low-contrast input matching the web portal: a soft gray fill with a
  hairline border.

  Every color is sourced from `getPalette()` as explicit hex rather than
  Uniwind CSS-variable utilities. CSS variables (Uniwind `field`, `foreground`,
  `border` tokens) do not resolve inside bottom-sheet portals, so class-based
  styling renders black there; hex values render correctly everywhere.

  `error` doubles as the invalid flag: passing a message turns the field red
  and renders it, which is how every calling screen already uses this.
*/
export const Input = forwardRef<TextInputInstance, InputProps>(
  ({ label, error, hint, style, placeholderTextColor, onFocus, onBlur, editable = true, ...props }, ref) => {
    const isDark = useColorScheme() === "dark";
    const palette = getPalette(isDark);
    const isInvalid = Boolean(error);
    const [focused, setFocused] = useState(false);
    const accentInk = getTone(isDark, "accent").ink;

    return (
      <View style={styles.wrap}>
        {label ? (
          <Text style={[styles.label, { color: isInvalid ? palette.danger : focused ? accentInk : palette.foreground }]}>{label}</Text>
        ) : null}
        <View
          style={[
            styles.box,
            {
              backgroundColor: editable ? palette.surface : palette.surfaceSecondary,
              borderColor: isInvalid ? palette.danger : focused ? accentInk : palette.separator,
            },
          ]}
        >
          <TextInput
            maxFontSizeMultiplier={1.25}
            ref={ref}
            accessibilityLabel={label}
            accessibilityHint={error || hint}
            accessibilityState={{ disabled: !editable }}
            editable={editable}
            placeholderTextColor={placeholderTextColor ?? palette.muted}
            selectionColor={palette.accent}
            style={[styles.input, { color: palette.foreground }, style]}
            {...props}
            onFocus={(event) => { setFocused(true); onFocus?.(event); }}
            onBlur={(event) => { setFocused(false); onBlur?.(event); }}
          />
        </View>
        {error ? (
          <Text accessibilityLiveRegion="polite" style={[styles.feedback, { color: palette.danger }]}>{error}</Text>
        ) : hint ? (
          <Text style={[styles.feedback, { color: palette.muted }]}>{hint}</Text>
        ) : null}
      </View>
    );
  },
);

Input.displayName = "Input";

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: 14, lineHeight: 18, fontFamily: fonts.semibold },
  box: {
    borderWidth: 1,
    borderRadius: radius.md,
  },
  input: {
    fontSize: 15,
    fontFamily: fonts.regular,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  feedback: { fontSize: 13, lineHeight: 18, marginTop: 2, fontFamily: fonts.regular },
});
