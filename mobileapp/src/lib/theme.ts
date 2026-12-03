/**
 * Zcron design tokens — the web portal's ChatGPT theme, on mobile.
 *
 * Dark: an almost-black canvas, graphite surfaces, hairline borders and
 * neutral white primary actions. Light: the same structure in white and soft
 * greys with black actions. Purple is reserved for accents (links, focus,
 * the assistant). Flat — no gradients — with one sans, Plus Jakarta Sans.
 *
 * Colors mirror the CSS variables in `src/global.css` (which drive every
 * `className`). Native chrome that never sees a class name reads these.
 * Keep the two in step; `scripts/check-ui-theme.cjs` checks contrast.
 * See docs/DESIGN_SYSTEM.md.
 */
export const palette = {
  light: {
    background: "#f4f4f5",
    surface: "#ffffff",
    surfaceSecondary: "#efeff1",
    surfaceTertiary: "#e4e4e7",
    foreground: "#0d0d0d",
    muted: "#5d5d5d",
    border: "#e9e9ec",
    separator: "#d4d4d8",
    placeholder: "#8f8f8f",
    /** Purple: links, active states, progress, the assistant. */
    accent: "#7c4ddc",
    accentForeground: "#ffffff",
    /** Primary action fill — the black pill. */
    ink: "#0d0d0d",
    inkForeground: "#ffffff",
    /** Soft highlight. Always paired with `ink` text. */
    lime: "#e4d7fb",
    success: "#1a7f4b",
    warning: "#9a5b00",
    danger: "#c62828",
    info: "#1f62b8",
  },
  dark: {
    background: "#0b0b0b",
    surface: "#171717",
    surfaceSecondary: "#212121",
    surfaceTertiary: "#2a2a2a",
    foreground: "#f3f3f3",
    muted: "#a6a6a6",
    border: "#262626",
    separator: "#3a3a3a",
    placeholder: "#7d7d7d",
    accent: "#a376ed",
    accentForeground: "#17121f",
    /** Primary action fill — the white pill, as in ChatGPT. */
    ink: "#ececec",
    inkForeground: "#0b0b0b",
    lime: "#d9c8fa",
    success: "#83c79a",
    warning: "#ddb76d",
    danger: "#f07676",
    info: "#82b5ee",
  },
} as const;

/* `as const` narrows each value to its own literal, so `light` and `dark` are
   nominally different types. Widening to `string` makes them one shape. */
export type Palette = { readonly [K in keyof (typeof palette)["light"]]: string };

export const getPalette = (isDark: boolean): Palette => (isDark ? palette.dark : palette.light);

/**
 * The hero card: flat graphite in both schemes (ChatGPT's raised surface),
 * with a soft purple for its one accent. `gradientFrom`/`gradientTo` stay for
 * older call sites and are the same flat colour — no gradients.
 */
export const summaryPalette = {
  background: "#1c1c1c",
  gradientFrom: "#1c1c1c",
  gradientTo: "#1c1c1c",
  glowA: "#a376ed",
  glowB: "#8b8ff3",
  border: "rgba(255,255,255,0.08)",
  foreground: "#ffffff",
  muted: "#b4b4b4",
  accent: "#c4a7f5",
  divider: "rgba(255,255,255,0.12)",
  control: "rgba(255,255,255,0.10)",
  /** Kept for older call sites. */
  ring: "#3a3a3a",
  ringFill: "#2a2a2a",
} as const;

export type Tone = "accent" | "success" | "warning" | "danger" | "info" | "neutral";

/**
 * Tonal pairs for icon discs, badges and status washes: a soft fill and an
 * ink that reads on it (≥ 4.5:1, checked).
 */
const tones = {
  light: {
    accent: { fill: "#efe8fc", ink: "#5b2fb8" },
    success: { fill: "#def3e6", ink: "#0f5c35" },
    warning: { fill: "#fdefd6", ink: "#8a4600" },
    danger: { fill: "#fde4e4", ink: "#a8141f" },
    info: { fill: "#e0eefc", ink: "#0a5291" },
    neutral: { fill: "#efefef", ink: "#454545" },
  },
  dark: {
    accent: { fill: "rgba(163,118,237,0.18)", ink: "#cdb6f7" },
    success: { fill: "rgba(131,199,154,0.16)", ink: "#a8dcb9" },
    warning: { fill: "rgba(248,192,98,0.16)", ink: "#fcd38f" },
    danger: { fill: "rgba(255,107,107,0.16)", ink: "#ffaaaa" },
    info: { fill: "rgba(108,182,245,0.16)", ink: "#acd6fa" },
    neutral: { fill: "rgba(255,255,255,0.08)", ink: "#d6d6d6" },
  },
} as const;

export const getTone = (isDark: boolean, tone: Tone): { fill: string; ink: string } =>
  (isDark ? tones.dark : tones.light)[tone];

/**
 * Pastel tiles (classes, stat tiles) — the soft, colorful layer the
 * references use. They identify *things* (a class, a metric), never status.
 * Each ink is ≥ 4.5:1 on its fill (checked).
 */
export type Pastel = "mint" | "sky" | "peach" | "lilac" | "lemon";
const pastels = {
  light: {
    mint: { fill: "#d9f4e4", ink: "#0d4f33" },
    sky: { fill: "#dcebfb", ink: "#0c4377" },
    peach: { fill: "#ffe5d3", ink: "#7c330a" },
    lilac: { fill: "#e9e4fb", ink: "#46348f" },
    lemon: { fill: "#f8efc4", ink: "#5e4800" },
  },
  dark: {
    mint: { fill: "#163a2a", ink: "#a9edc7" },
    sky: { fill: "#152c44", ink: "#b5d6f7" },
    peach: { fill: "#40261a", ink: "#ffcba8" },
    lilac: { fill: "#2a2546", ink: "#d4cbfa" },
    lemon: { fill: "#3a3317", ink: "#f3e3a0" },
  },
} as const;
export const PASTELS: Pastel[] = ["mint", "sky", "peach", "lilac", "lemon"];
export const getPastel = (isDark: boolean, p: Pastel) => (isDark ? pastels.dark : pastels.light)[p];
/** Stable pastel for a string (e.g. a class title), so a class keeps its color. */
export function pastelFor(key: string): Pastel {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return PASTELS[Math.abs(h) % PASTELS.length];
}

/* ── Typography ──────────────────────────────────────────────────────────
   One family, Plus Jakarta Sans, in four weights. Custom fonts on Android
   need one family name per weight, so roles name the family directly and
   never set `fontWeight`. Keys are registered in `src/app/_layout.tsx`. */
export const fonts = {
  regular: "PlusJakartaSans-Regular",
  medium: "PlusJakartaSans-Medium",
  semibold: "PlusJakartaSans-SemiBold",
  bold: "PlusJakartaSans-Bold",
} as const;

export const type = {
  /** Welcome hero only. */
  hero: { fontFamily: fonts.bold, fontSize: 32, lineHeight: 38, letterSpacing: -0.9 },
  /** Top-level screen titles. */
  title: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },
  /** Pushed screens with a back control. */
  titleCompact: { fontFamily: fonts.bold, fontSize: 19, lineHeight: 24, letterSpacing: -0.3 },
  /** The focal number on the hero card. */
  figure: { fontFamily: fonts.semibold, fontSize: 30, lineHeight: 36, letterSpacing: -0.8 },
  /** Secondary metrics. */
  figureSm: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28, letterSpacing: -0.5 },
  /** Section headings. */
  section: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, letterSpacing: -0.2 },
  /** Small context label above a title or figure (sentence case). */
  eyebrow: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, letterSpacing: 0 },
  /** Codes (org codes, referral codes). */
  code: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, letterSpacing: 1.6 },
} as const;

/** Display roles follow the system text size, but stop before layouts break. */
export const DISPLAY_MAX_SCALE = 1.15;

/* ── Spacing, shape, elevation ───────────────────────────────────────── */
export const space = {
  gutter: 20,
  section: 28,
  stack: 12,
  inset: 18,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 24,
  xl: 30,
  pill: 999,
} as const;

/** Soft, wide, low-opacity shadow — cards float instead of being outlined. */
export const elevation = {
  card: {
    shadowColor: "#000000",
    shadowOpacity: 0.04,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  floating: {
    shadowColor: "#000000",
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
} as const;

/**
 * Spring presets in Apple's damping-ratio / response vocabulary.
 * `standard` is critically damped; `gentle` is for gesture-led motion;
 * `press` is for instant press feedback.
 */
export const spring = {
  standard: { damping: 26, stiffness: 260, mass: 1 },
  gentle: { damping: 17, stiffness: 220, mass: 1 },
  press: { damping: 20, stiffness: 400, mass: 0.7 },
} as const;
