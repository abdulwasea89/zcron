"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, X } from "lucide-react";

/**
 * Split create dialog: a live preview on the left, the current step on the
 * right, a segmented progress bar and one primary action. Steps are owned by
 * the caller; this only draws the frame and handles close and focus.
 */
export function StepDialog({
  open,
  onClose,
  step,
  total,
  onBack,
  title,
  description,
  preview,
  children,
  primary,
  onPrimary,
  primaryDisabled,
  primaryLoading,
  onSkip,
}: {
  open: boolean;
  onClose: () => void;
  step: number;
  total: number;
  onBack?: () => void;
  title: string;
  description?: string;
  preview: ReactNode;
  children: ReactNode;
  primary: string;
  onPrimary: () => void;
  primaryDisabled?: boolean;
  primaryLoading?: boolean;
  onSkip?: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const restore = useRef<HTMLElement | null>(null);
  // Held in a ref so a new onClose each render doesn't re-run the open effect
  // (which would steal focus back to the first field on every keystroke).
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });

  useEffect(() => {
    if (!open) return;
    restore.current = document.activeElement as HTMLElement;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeRef.current(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      restore.current?.focus?.();
    };
  }, [open]);

  // Each step starts with its first field focused.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>(".step-body input, .step-body select, .step-body textarea, .step-body button[data-autofocus]")?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open, step]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      <div className="step-scrim absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="step-panel relative grid h-[min(640px,calc(100dvh-32px))] w-full max-w-[1000px] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--popover)] md:grid-cols-2"
      >
        <div className="step-stage relative hidden overflow-hidden border-r border-[var(--border)] md:flex md:items-center md:justify-center" aria-hidden="true">
          {preview}
        </div>

        <form
          className="flex min-h-0 flex-col px-6 pb-6 pt-5 sm:px-10"
          onSubmit={(e) => { e.preventDefault(); if (!primaryDisabled && !primaryLoading) onPrimary(); }}
        >
          <div className="flex h-8 items-center gap-3">
            {onBack && step > 1 ? (
              <button type="button" onClick={onBack} aria-label="Back" className="-ml-1.5 flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground">
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : <span className="w-0" />}
            <div className="flex flex-1 gap-1" aria-hidden="true">
              {Array.from({ length: total }, (_, i) => (
                <span key={i} className={`h-[3px] flex-1 rounded-full transition-colors duration-300 ${i < step ? "bg-foreground" : "bg-foreground/15"}`} />
              ))}
            </div>
            <span className="text-xs tabular-nums text-muted-foreground" aria-live="polite">{step}/{total}</span>
            <button type="button" onClick={onClose} aria-label="Close" className="-mr-1.5 flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div key={step} className="step-body mt-12 min-h-0 flex-1 overflow-y-auto">
            <h2 className="text-[20px] font-medium tracking-[-0.01em] text-foreground">{title}</h2>
            {description && <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>}
            <div className="mt-7">{children}</div>
          </div>

          <div className="mt-6 flex flex-col items-center gap-2">
            <button
              type="submit"
              disabled={primaryDisabled || primaryLoading}
              className="step-primary h-10 w-full rounded-lg text-sm font-medium transition-[transform,opacity] duration-150 active:scale-[0.99] disabled:cursor-not-allowed"
            >
              {primaryLoading ? "Working…" : primary}
            </button>
            {onSkip && (
              <button type="button" onClick={onSkip} className="h-8 text-[13px] text-muted-foreground hover:text-foreground">Skip for now</button>
            )}
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
