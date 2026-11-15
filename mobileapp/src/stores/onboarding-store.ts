import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createStorage } from "./storage";

interface OnboardingState {
  /** True once the first-run slides have been finished or skipped. */
  seen: boolean;
  hydrated: boolean;
  markSeen: () => void;
  setHydrated: () => void;
}

/** First-run onboarding: shown once per install, before the welcome screen. */
export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      seen: false,
      hydrated: false,
      markSeen: () => set({ seen: true }),
      setHydrated: () => set({ hydrated: true }),
    }),
    {
      name: "onboarding-storage",
      storage: createJSONStorage(() => createStorage("onboarding")),
      partialize: (s) => ({ seen: s.seen }),
      // Runs after hydration (also when nothing was stored yet). Uses the
      // hydrated state's own action: the store binding isn't assigned yet
      // when web storage hydrates synchronously during creation.
      onRehydrateStorage: () => (state) => state?.setHydrated(),
    },
  ),
);
