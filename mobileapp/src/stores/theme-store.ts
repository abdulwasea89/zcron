import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { Uniwind } from "uniwind";
import { createStorage } from "./storage";

export type ThemeMode = "system" | "light" | "dark";

/** A theme change waiting for the reveal animation (see components/theme-reveal.tsx). */
export interface ThemeReveal {
  mode: ThemeMode;
  /** Where the user tapped — the new theme spreads out from here. */
  x: number;
  y: number;
  /** Explicit light/dark target; null for "system" (unknown until applied). */
  toDark: boolean | null;
}

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  /** Pending animated change; the overlay applies `setMode` when it covers the screen. */
  reveal: ThemeReveal | null;
  /** Change theme with the light-wave reveal from a tap point. */
  changeWithReveal: (mode: ThemeMode, x: number, y: number) => void;
  clearReveal: () => void;
}

/**
 * Apply a theme everywhere at once. Uniwind switches the CSS-variable theme
 * (every `className` color) and, on iOS/Android, also sets React Native's
 * `Appearance` — so `useColorScheme()`, and every native color read from
 * `theme.ts`, follows the same choice.
 */
export function applyTheme(mode: ThemeMode) {
  try {
    Uniwind.setTheme(mode);
  } catch {
    // An unregistered theme name would throw; fall back to the system scheme.
    Uniwind.setTheme("system");
  }
}

/** The user's appearance choice, remembered across launches. */
export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: "system",
      setMode: (mode) => {
        applyTheme(mode);
        set({ mode });
      },
      reveal: null,
      changeWithReveal: (mode, x, y) =>
        set({ reveal: { mode, x, y, toDark: mode === "system" ? null : mode === "dark" } }),
      clearReveal: () => set({ reveal: null }),
    }),
    {
      name: "theme-storage",
      storage: createJSONStorage(() => createStorage("theme")),
      partialize: (state) => ({ mode: state.mode }),
      onRehydrateStorage: () => (state) => {
        if (state?.mode && state.mode !== "system") applyTheme(state.mode);
      },
    },
  ),
);
