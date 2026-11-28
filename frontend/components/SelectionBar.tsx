"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, X } from "lucide-react";

/** Floating bar for bulk actions on selected table rows. Escape clears it. */
export function SelectionBar({
  count,
  noun = "selected",
  onClear,
  actions,
}: {
  count: number;
  noun?: string;
  onClear: () => void;
  actions: { label: string; icon?: ReactNode; onClick: () => void; danger?: boolean; disabled?: boolean }[];
}) {
  // The action just used briefly shows a tick, then returns to its icon.
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    if (count === 0) return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      // Leave Escape to any dialog or menu that is open.
      if (document.querySelector('[role="dialog"], [role="menu"], .ai-window')) return;
      onClear();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [count, onClear]);

  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setDone(null), 1400);
    return () => window.clearTimeout(t);
  }, [done]);

  if (count === 0) return null;
  return (
    <div role="toolbar" aria-label="Bulk actions" className="selection-bar fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--popover)] p-1.5 pl-3">
      <span className="text-[13px] tabular-nums text-foreground">{count} {noun}</span>
      <button type="button" onClick={onClear} aria-label="Clear selection" title="Clear (Esc)" className="ml-0.5 grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground">
        <X className="size-3.5" aria-hidden="true" />
      </button>
      <span className="mx-1 h-5 w-px bg-[var(--border)]" aria-hidden="true" />
      {actions.map((a) => (
        <button
          key={a.label}
          type="button"
          onClick={() => { a.onClick(); setDone(a.label); }}
          disabled={a.disabled}
          className={`flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] transition-colors disabled:opacity-40 [&>svg]:size-4 ${a.danger ? "text-danger hover:bg-danger-bg" : "text-foreground hover:bg-foreground/[0.06]"}`}
        >
          {done === a.label ? <Check className="size-4 text-success" aria-hidden="true" /> : a.icon}
          {done === a.label && /copy/i.test(a.label) ? "Copied" : a.label}
        </button>
      ))}
    </div>
  );
}

/** A table checkbox that can show the "some selected" state. */
export function RowCheck({ checked, indeterminate, onChange, label }: { checked: boolean; indeterminate?: boolean; onChange: () => void; label: string }) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      ref={(el) => { if (el) el.indeterminate = !!indeterminate; }}
      onChange={onChange}
      onClick={(e) => e.stopPropagation()}
      className="row-check"
    />
  );
}
