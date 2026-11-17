"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CreateGymForm } from "./CreateGymForm";

/* Create-workspace modal, built on the same shell as the settings dialog:
   blurred scrim, rounded panel, floating close button, short exit animation. */
export function CreateGymDialog({ onClose }: { onClose: () => void }) {
  const [closing, setClosing] = useState(false);

  function close() {
    if (closing) return;
    setClosing(true);
    window.setTimeout(onClose, 130);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6">
      <div
        className={`absolute inset-0 bg-black/40 backdrop-blur-[2px] ${closing ? "animate-fade-out" : "animate-fade-in"}`}
        onClick={close}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-gym-title"
        className={`relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-[var(--border)] bg-background shadow-2xl ${
          closing ? "animate-dialog-out" : "animate-dialog-in"
        }`}
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-3 top-3 z-20 flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:px-8">
          <span className="mb-3 inline-flex rounded-full border border-violet-border bg-violet-soft px-2 py-0.5 text-[11px] font-medium text-violet">New workspace</span>
          <h2 id="create-gym-title" className="text-[18px] font-semibold tracking-tight text-foreground">Create a new gym</h2>
          <p className="mt-1 mb-6 text-sm text-muted-foreground">Add another gym to your account. The workspace unlocks once payment succeeds.</p>
          <CreateGymForm onCancel={close} onCreated={onClose} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
