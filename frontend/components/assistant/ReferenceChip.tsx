"use client";

import type { ReactNode } from "react";
import type { Reference } from "./ReferencePicker";

/* A referenced record travels to the model as a plain `@kind:"label"` token
   (one text protocol, resolved by the assistant's lookup tools). People never
   see the token: the composer shows it as a chip, and sent messages render it
   back into the same chip. */

const TOKEN = /@(plan|member|company):"([^"]+)"/g;

export function referenceToken(ref: Reference): string {
  return `@${ref.kind}:"${ref.label.replaceAll('"', "'")}"`;
}

const KIND_ICON: Record<Reference["kind"], string> = {
  plan: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4",
  member: "M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0",
  company: "M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15",
};

export function ReferenceChip({ reference, onRemove }: { reference: Reference; onRemove?: () => void }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-md border border-violet-border bg-violet-soft py-0.5 pl-1.5 pr-1.5 align-middle text-[12px] font-medium leading-5 text-violet">
      <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={KIND_ICON[reference.kind]} />
      </svg>
      <span className="text-[10px] uppercase tracking-wide opacity-70">{reference.kind}</span>
      <span className="truncate text-foreground">{reference.label}</span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${reference.label}`}
          className="-mr-0.5 ml-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded text-violet/80 transition-colors hover:bg-violet/20 hover:text-violet"
        >
          <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
        </button>
      )}
    </span>
  );
}

/** Message text with every `@kind:"label"` token rendered as a chip. */
export function withReferenceChips(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const start = match.index ?? 0;
    if (start > last) out.push(text.slice(last, start));
    out.push(<ReferenceChip key={`${start}-${match[2]}`} reference={{ kind: match[1] as Reference["kind"], label: match[2] }} />);
    last = start + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
