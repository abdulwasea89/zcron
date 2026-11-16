import React from "react";
import { Text as RNText, type TextProps, type TextStyle } from "react-native";
import { DISPLAY_MAX_SCALE, fonts, type as t } from "@/lib/theme";

/**
 * Typographic roles from `theme.ts`. Screens use these instead of inline
 * `fontSize` / `fontFamily` literals so the scale stays coherent.
 *
 * Color comes from `className` (`text-foreground` by default); layout classes
 * add to the default color, an explicit `text-*` color replaces it.
 */
type RoleProps = TextProps & { className?: string };

const HAS_COLOR = /(^|\s)text-(foreground|muted|accent|success|warning|danger|info|white|background|accent-foreground|ink|ink-foreground)\b/;

function role(style: TextStyle, defaults: Partial<TextProps> & { className: string }) {
  return function Role({ className, style: extra, ...props }: RoleProps) {
    return (
      <RNText
        {...defaults}
        {...props}
        className={!className ? defaults.className : HAS_COLOR.test(className) ? className : `${defaults.className} ${className}`}
        style={[style, extra]}
      />
    );
  };
}

const numeric: TextStyle = { fontVariant: ["tabular-nums"] };

export const Hero = role(t.hero as TextStyle, { className: "text-foreground", accessibilityRole: "header", maxFontSizeMultiplier: DISPLAY_MAX_SCALE });
export const Title = role(t.title as TextStyle, { className: "text-foreground", accessibilityRole: "header", maxFontSizeMultiplier: DISPLAY_MAX_SCALE });
export const TitleCompact = role(t.titleCompact as TextStyle, { className: "text-foreground", accessibilityRole: "header", maxFontSizeMultiplier: DISPLAY_MAX_SCALE });
export const SectionTitle = role(t.section as TextStyle, { className: "text-foreground", accessibilityRole: "header", maxFontSizeMultiplier: DISPLAY_MAX_SCALE });
export const Figure = role({ ...(t.figure as TextStyle), ...numeric }, { className: "text-foreground", maxFontSizeMultiplier: DISPLAY_MAX_SCALE });
export const FigureSm = role({ ...(t.figureSm as TextStyle), ...numeric }, { className: "text-foreground", maxFontSizeMultiplier: DISPLAY_MAX_SCALE });
/** Small sentence-case context label above a title or figure. */
export const Eyebrow = role(t.eyebrow as TextStyle, { className: "text-muted", maxFontSizeMultiplier: 1.4 });
/** Codes: org codes, referral codes. Selectable so they can be copied. */
export const Code = role(t.code as TextStyle, { className: "text-foreground", selectable: true, maxFontSizeMultiplier: DISPLAY_MAX_SCALE });

/**
 * A formatted amount with the fractional part set lighter and smaller —
 * `$1,243` in full weight, `.50` receding — so the meaningful digits lead.
 * Falls back to a single run when there's no decimal separator.
 */
export function Money({ value, size = "lg", color, className }: { value: string; size?: "xl" | "lg" | "md"; color?: string; className?: string }) {
  // "xl": the hero figure on finance-style screens. Its own lineHeight keeps
  // Android from clipping the top of the digits.
  const base = size === "xl" ? { ...t.figure, fontSize: 42, lineHeight: 50, letterSpacing: -1.4 } : size === "lg" ? t.figure : t.figureSm;
  const match = value.match(/^(.*?)([.,]\d{2})(\D*)$/);
  const style = [base as TextStyle, numeric, color ? { color } : null];
  if (!match) {
    return <RNText accessibilityLabel={value} maxFontSizeMultiplier={DISPLAY_MAX_SCALE} className={color ? undefined : className ?? "text-foreground"} style={style}>{value}</RNText>;
  }
  const [, whole, cents, suffix] = match;
  return (
    <RNText accessibilityLabel={value} maxFontSizeMultiplier={DISPLAY_MAX_SCALE} className={color ? undefined : className ?? "text-foreground"} style={style}>
      {whole}
      <RNText style={{ fontFamily: fonts.regular, fontSize: base.fontSize * 0.62, opacity: 0.55 }}>{cents}{suffix}</RNText>
    </RNText>
  );
}
