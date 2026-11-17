import { BRAND } from "@/lib/site";

/** "Z" mark with a tick at the top-left and bottom-right corners. */
export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path d="M4 11V4h24L4 28h24v-7" stroke="currentColor" strokeWidth="3.2" strokeLinecap="square" strokeLinejoin="miter" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className="h-7 w-7 text-[var(--landing-accent,var(--brand))]" />
      <span className="text-[19px] font-semibold uppercase tracking-[0.08em]">{BRAND}</span>
    </span>
  );
}
