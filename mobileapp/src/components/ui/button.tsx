import React from "react";
import { useColorScheme } from "react-native";
import { Button as HButton, Spinner } from "heroui-native";
import { getPalette } from "@/lib/theme";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

type HButtonProps = React.ComponentProps<typeof HButton>;

/*
  HeroUI's Button is a discriminated union on `feedbackVariant`. We always
  render the default `scale-highlight` branch, so narrow the props to exactly
  that branch to keep the spread type-safe.
*/
type ScaleHighlightButtonProps = Extract<HButtonProps, {
  feedbackVariant?: "scale-highlight";
}>;

interface ButtonProps
  extends Omit<ScaleHighlightButtonProps, "variant" | "children"> {
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  children?: React.ReactNode;
}

/**
 * Pill-shaped actions: filled brand primary, quiet tonal secondary, danger,
 * and ghost. Pills are reserved for things you tap; data surfaces stay
 * near-square (see DESIGN_SYSTEM.md → Shape).
 */
const variantMap: Record<ButtonVariant, NonNullable<HButtonProps["variant"]>> = {
  primary: "primary",
  secondary: "secondary",
  danger: "danger",
  ghost: "ghost",
};

export function Button({
  variant = "primary",
  loading = false,
  disabled = false,
  children,
  className = "",
  accessibilityLabel,
  accessibilityState,
  size,
  ...props
}: ButtonProps) {
  const scheme = useColorScheme();
  const isDark = scheme === "dark";

  /* Spinner tint per variant — filled buttons need the inverted (light) tint.
     Uses concrete hex values: CSS token names like "accent-foreground" are not
     valid SVG stopColors and break the HeroUI color parser. */
  const p = getPalette(isDark);
  const spinnerColorMap: Record<ButtonVariant, string> = {
    primary: p.inkForeground,
    secondary: p.foreground,
    danger: isDark ? "#1d0403" : "#ffffff",
    ghost: p.foreground,
  };
  // HeroUI's size classes hard-code heights (48/56pt) that win over min-h
  // classes, so the height is set inline: 42pt, or 36pt for compact buttons.
  const small = size === "sm";
  const height = small ? 36 : 42;
  const sizeStyle = { height, minHeight: height, paddingHorizontal: small ? 14 : 18 };
  const labelStyle = { fontSize: small ? 13 : 14, lineHeight: small ? 17 : 18 };
  return (
    <HButton
      className={`rounded-full ${className}`}
      size={small ? "sm" : "md"}
      variant={variantMap[variant]}
      feedbackVariant="scale-highlight"
      isDisabled={disabled || loading}
      accessibilityLabel={accessibilityLabel ?? (typeof children === "string" ? children : undefined)}
      accessibilityState={{ ...accessibilityState, busy: loading, disabled: disabled || loading }}
      {...props}
      // The black pill. Inline style outranks HeroUI's variant class.
      style={[sizeStyle, variant === "primary" ? { backgroundColor: p.ink } : null, props.style as object]}
    >
      {loading ? (
        <Spinner color={spinnerColorMap[variant]} />
      ) : typeof children === "string" ? (
        <HButton.Label maxFontSizeMultiplier={1.15} style={[labelStyle, variant === "primary" ? { color: p.inkForeground } : null]}>{children}</HButton.Label>
      ) : (
        children
      )}
    </HButton>
  );
}
