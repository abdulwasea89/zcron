/**
 * Acron design tokens — "soft premium".
 *
 * A light, tinted canvas with borderless white cards, one friendly geometric
 * sans (Plus Jakarta Sans), black pill primary actions, a deep-green gradient
 * hero, and a floating pill tab bar. Dark mode keeps the same structure on
 * neutral charcoal.
 *
 * Colors mirror the CSS variables in `src/global.css` (which drive every
 * `className`). Native chrome that never sees a class name reads these.
 * Keep the two in step; `scripts/check-ui-theme.cjs` checks contrast.
 * See docs/DESIGN_SYSTEM.md.
 */
export const palette = {
  light: {
    background: "#eff2f0",
    surface: "#ffffff",
    surfaceSecondary: "#f4f6f5",
    surfaceTertiary: "#e6ebe8",
    foreground: "#0f1412",
    muted: "#5b6862",
    border: "#e2e7e4",
    separator: "#cdd5d1",
    placeholder: "#86928c",
    /** Brand green: links, active states, progress. */
    accent: "#11744b",
    accentForeground: "#ffffff",
    /** Primary action fill — the black pill. */
    ink: "#0f1412",
    inkForeground: "#ffffff",
    /** Highlight: active tab disc, hero chips. Always paired with `ink` text. */
    lime: "#c6f36d",
    success: "#0f7a45",
    warning: "#a85d00",
    danger: "#cc1f2b",
    info: "#0a66b0",
  },
  dark: {
    background: "#0b0d0c",
    surface: "#161a18",
    surfaceSecondary: "#1e2321",
    surfaceTertiary: "#2a302d",
    foreground: "#f1f4f2",
    muted: "#9aa6a0",
    border: "#232926",
    separator: "#3b433f",
    placeholder: "#78847e",
    accent: "#4fd394",
    accentForeground: "#04130b",
    ink: "#f1f4f2",
    inkForeground: "#0b0d0c",
    lime: "#c6f36d",
    success: "#3ddc97",
    warning: "#f8c062",
    danger: "#ff6b6b",
    info: "#6cb6f5",
  },
} as const;

/* `as const` narrows each value to its own literal, so `light` and `dark` are
   nominally different types. Widening to `string` makes them one shape. */
export type Palette = { readonly [K in keyof (typeof palette)["light"]]: string };

export const getPalette = (isDark: boolean): Palette => (isDark ? palette.dark : palette.light);

/**
 * The hero card: a deep-green gradient with soft lime/teal glows (drawn with
 * react-native-svg). Identical in both schemes so it reads as the same object.
 */
export const summaryPalette = {
  background: "#0c3b2b",
  gradientFrom: "#0a2f22",
  gradientTo: "#12634a",
  glowA: "#c6f36d",
  glowB: "#2ed3b7",
  border: "rgba(255,255,255,0.08)",
  foreground: "#ffffff",
  muted: "#cfe3d9",
  accent: "#c6f36d",
  divider: "rgba(255,255,255,0.14)",
  control: "rgba(255,255,255,0.12)",
  /** Kept for older call sites. */
  ring: "#1d5a43",
  ringFill: "#0f4632",
} as const;

export type Tone = "accent" | "success" | "warning" | "danger" | "info" | "neutral";

/**
 * Tonal pairs for icon discs, badges and status washes: a soft fill and an
 * ink that reads on it (≥ 4.5:1, checked).
 */
const tones = {
  light: {
    accent: { fill: "#dcf3e6", ink: "#0b5b3a" },
    success: { fill: "#dcf3e6", ink: "#0b5b3a" },
    warning: { fill: "#fdefd6", ink: "#8a4600" },
    danger: { fill: "#fde4e4", ink: "#a8141f" },
    info: { fill: "#e0eefc", ink: "#0a5291" },
    neutral: { fill: "#eef1ef", ink: "#46524c" },
  },
  dark: {
    accent: { fill: "rgba(79,211,148,0.16)", ink: "#8ce6b9" },
    success: { fill: "rgba(61,220,151,0.15)", ink: "#8debc2" },
    warning: { fill: "rgba(248,192,98,0.16)", ink: "#fcd38f" },
    danger: { fill: "rgba(255,107,107,0.16)", ink: "#ffaaaa" },
    info: { fill: "rgba(108,182,245,0.16)", ink: "#acd6fa" },
    neutral: { fill: "rgba(241,244,242,0.08)", ink: "#d6deda" },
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
    shadowColor: "#1d2a24",
    shadowOpacity: 0.06,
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
