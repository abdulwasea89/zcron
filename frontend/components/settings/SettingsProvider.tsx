"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import { useRouter } from "next/navigation";

/* ── Settings ─────────────────────────────────────────────────────────────
   Settings is its own page (/app/settings) with a section rail, like
   Accordee. `open()` keeps its old name so every existing caller still works. */

interface SettingsDialogValue {
  open: () => void;
}

const SettingsDialogContext = createContext<SettingsDialogValue | null>(null);

/** Lets any descendant open the settings modal. */
export function useSettingsDialog(): SettingsDialogValue | null {
  return useContext(SettingsDialogContext);
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const open = useCallback(() => router.push("/app/settings"), [router]);
  const value = useMemo(() => ({ open }), [open]);

  return (
    <SettingsDialogContext.Provider value={value}>
      {children}
    </SettingsDialogContext.Provider>
  );
}
