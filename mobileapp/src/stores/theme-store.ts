import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { Uniwind } from "uniwind";
import { createStorage } from "./storage";

export type ThemeMode = "system" | "light" | "dark";

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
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
    }),
    {
      name: "theme-storage",
      storage: createJSONStorage(() => createStorage("theme")),
      onRehydrateStorage: () => (state) => {
        if (state?.mode && state.mode !== "system") applyTheme(state.mode);
      },
    },
  ),
);
