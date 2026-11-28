"use client";

import { useEffect, useRef, useState } from "react";
import { ReferenceChip } from "./ReferenceChip";
import type { Reference } from "./ReferencePicker";

/* ── ChatComposer ─────────────────────────────────────────────────────────
   The prompt field itself — auto-growing textarea plus send button. Shared by
   the dashboard's floating bar (`ChatInput`) and the in-session composer so
   the grow-and-cap behaviour has exactly one implementation.

   The send button is inset from the box by the container's padding on every
   side — top, right and bottom all measure the same. That falls out of one
   rule: the button must be exactly as tall as the field, so no centring gap
   is left over above or below it. A one-line field is `py-2` + `leading-6` =
   40px, so the button is `h-10` and the row is button-height. The container's
   padding is then the only inset there is, and it applies to all three sides.

   Two things break that equality, both of which look plausible until you
   measure. An `mb-*` on the button (an optical nudge against a taller field)
   adds to the bottom gap alone. And a field taller than the button leaves
   `(field - button) / 2` of slack above and below, but not on the right — so
   if either size moves, move both.

   The row stays `items-end` rather than `items-center`: the box is bottom-
   anchored and grows upward, so keeping the button on the last-line axis
   holds it still as you type. Centring it would make it slide down the box
   with every new line.

   Once the textarea caps out it scrolls, and that scrollbar is tinted to the
   send button's brand green so the two read as one control. Nothing is drawn
   before the cap — the scrollbar rules only apply with `overflow-y-auto`.
   Both the Firefox (`scrollbar-*`) and WebKit (`::-webkit-scrollbar`) forms
   are needed; neither engine understands the other's. */

/** Grow one line at a time until this many, then stop and scroll. */
const MAX_ROWS = 5;

/* The bordered box around the row. The invariant parts — border, fill, focus
   ring — are separated from the radius and padding, which are what set the
   bar's size. */
const CHAT_COMPOSER_BOX =
  "border border-foreground/15 bg-surface shadow-sm transition-[border-color,box-shadow] duration-150 focus-within:border-violet-border focus-within:shadow-[0_0_0_4px_var(--violet-soft)]";

/* One size, for the in-session composer on the assistant page (`ChatPanel`).
   At rest the row is one line, and the field's height + padding + border fill
   the radius to a full pill — the same shape as the circular send button. The
   send button is exactly as tall as the field, so no centring slack is left
   above or below it, and the container's padding is the only inset on every
   side:

     40px field (`py-2` + `leading-6`) + `p-2` + 1px border = 58px,
     against `rounded-[28px]` and an `h-10` button.

   The slack goes in padding rather than in the line box, because the field is
   read as prose. If this size moves, move the field, the button and the radius
   together. */
const SHELL = "rounded-[28px] p-2";
const FIELD = "px-3 py-2 leading-6";

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  /** A reply is in flight — blocks a second send without clearing the field. */
  sending?: boolean;
  disabled?: boolean;
  placeholder?: string;
  /** Shell classes appended after the composer's own box. */
  className?: string;
  autoFocus?: boolean;
  ariaLabel?: string;
  /** Bump this to focus the field without remounting (keyboard shortcut). */
  focusSignal?: number;
  /** When given, a leading "+" button opens a record-reference picker. */
  onReference?: () => void;
  referenceOpen?: boolean;
  /** Adds the welcome-screen review prompt shortcut. */
  onReview?: () => void;
  /** Records attached to this prompt, shown as removable chips. */
  references?: Reference[];
  onRemoveReference?: (index: number) => void;
}

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  sending = false,
  disabled = false,
  placeholder = "Ask about members, revenue, or payroll…",
  className = "",
  autoFocus = false,
  ariaLabel = "Ask the assistant",
  focusSignal = 0,
  onReference,
  referenceOpen = false,
  onReview,
  references = [],
  onRemoveReference,
}: ChatComposerProps) {
  const [capped, setCapped] = useState(false);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  const canSend = (value.trim().length > 0 || references.length > 0) && !sending && !disabled;

  // Auto-grow: collapse first so the box can also shrink when text is
  // deleted, then grow to fit content up to MAX_ROWS. The cap is derived
  // from the element's own line-height and padding rather than a hardcoded
  // pixel guess, so it stays exactly 5 lines if the type scale ever moves.
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    el.style.height = "0px";
    const cs = getComputedStyle(el);
    const max = parseFloat(cs.lineHeight) * MAX_ROWS + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const next = Math.min(el.scrollHeight, max);
    el.style.height = `${next}px`;
    // Only allow a scrollbar once we've actually hit the cap, so shorter
    // content never shows a flash of scroll track.
    setCapped(el.scrollHeight > max);
  }, [value]);

  useEffect(() => {
    if (autoFocus) areaRef.current?.focus();
  }, [autoFocus]);

  // A shortcut elsewhere bumps focusSignal; focus the field without stealing
  // focus on the initial render (signal 0 is ignored).
  useEffect(() => {
    if (focusSignal > 0) areaRef.current?.focus();
  }, [focusSignal]);

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends; Shift+Enter inserts a newline (ChatGPT convention).
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSend) onSubmit();
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSend) onSubmit();
      }}
      className={`assistant-composer ${CHAT_COMPOSER_BOX} ${SHELL} ${className}`}
    >
      {/* items-end, not items-center: the box is bottom-anchored and grows
          upward, so a centred button would re-centre on every new line and
          drift up the screen as you type. Pinned to the bottom edge it holds
          a fixed position while the text grows above it. */}
      {references.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-2 pt-1.5" aria-label="Referenced records">
          {references.map((reference, index) => (
            <ReferenceChip
              key={`${reference.kind}:${reference.label}`}
              reference={reference}
              onRemove={onRemoveReference ? () => onRemoveReference(index) : undefined}
            />
          ))}
        </div>
      )}
      <div className="flex items-end gap-1">
        <textarea
          ref={areaRef}
          rows={1}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            // Backspace in an empty field drops the last attached record.
            if (e.key === "Backspace" && !value && references.length && onRemoveReference) {
              e.preventDefault();
              onRemoveReference(references.length - 1);
              return;
            }
            onKeyDown(e);
          }}
          placeholder={references.length ? "Ask about these records…" : placeholder}
          aria-label={ariaLabel}
          className={`w-full resize-none bg-transparent ${FIELD} text-sm text-foreground placeholder:text-muted-foreground focus:outline-none disabled:opacity-50 [scrollbar-color:var(--brand)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-brand [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar]:w-[3px] ${
            capped ? "overflow-y-auto" : "overflow-hidden"
          }`}
        />

      </div>
      {(onReference || onReview) && (
        <div className="mt-1 flex items-center gap-1 px-1">
          {onReference && (
            <button
              type="button"
              onClick={onReference}
              aria-label="Reference a record"
              aria-expanded={referenceOpen}
              title="Reference a plan, member or company"
              className="flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-foreground/10 px-2.5 text-xs text-muted-foreground transition-colors hover:border-violet-border hover:bg-violet-soft hover:text-violet focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand/60"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Reference
            </button>
          )}
          {onReview && (
            <button type="button" onClick={onReview} className="flex h-8 items-center rounded-full border border-foreground/10 px-2.5 text-xs text-muted-foreground transition-colors hover:border-violet-border hover:bg-violet-soft hover:text-violet focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand/60">
              Review for me
            </button>
          )}
          <span className="ml-auto flex items-center gap-1 px-2 text-xs text-muted-foreground" title="The assistant picks the right tools automatically">
            <svg className="h-3.5 w-3.5 text-violet" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 8.5 13.6 12l3.5 1.6-3.5 1.6L12 18.7l-1.6-3.5L6.9 13.6 10.4 12z" /><path d="M18 3v3M16.5 4.5h3" /></svg>
            Auto
          </span>
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Send"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-brand text-brand-foreground transition-colors hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand/60"
          >
            {sending ? (
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            )}
          </button>
        </div>
      )}
    </form>
  );
}
