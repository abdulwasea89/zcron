import React from "react";
import { Text as HText } from "heroui-native";
import { useColorScheme } from "react-native";
import { getTone } from "@/lib/theme";

type HTextProps = React.ComponentProps<typeof HText>;

/** A Tailwind text-color utility in `className` (`text-accent`, `text-danger/80`…). */
const COLOR_CLASS = /(^|\s)text-(accent|success|warning|danger|info|foreground|muted|white|black|background|accent-foreground|success-foreground|warning-foreground|danger-foreground)(\/\d+)?(\s|$)/;

/**
 * HeroUI's Text always applies its `color` variant (default foreground), and
 * that class wins over a color utility passed in `className`. Links, errors
 * and status text then render in plain foreground. When the caller sets a
 * color class, drop the variant so the class takes effect.
 */
export const Text = React.forwardRef<React.ComponentRef<typeof HText>, HTextProps>(function Text(
  { className, color, style, ...props },
  ref,
) {
  const ownsColor = typeof className === "string" && COLOR_CLASS.test(className);
  const accentInk = getTone(useColorScheme() === "dark", "accent").ink;
  const accentText = typeof className === "string" && /(^|\s)text-accent(\s|$)/.test(className);
  return (
    <HText
      ref={ref}
      className={className}
      style={[accentText ? { color: accentInk } : undefined, style]}
      // A value with no variant style: HeroUI substitutes "default" for undefined.
      color={ownsColor ? ("none" as unknown as HTextProps["color"]) : color}
      // Follow the system text size, but stop at 1.15× so a large phone
      // setting can't blow layouts apart. Callers can still override.
      maxFontSizeMultiplier={1.15}
      {...props}
    />
  );
});
