import { BRAND } from "@/lib/site";

/** "Z" mark with a tick at the top-left and bottom-right corners. Used for icons and previews. */
export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path d="M4 11V4h24L4 28h24v-7" stroke="currentColor" strokeWidth="3.2" strokeLinecap="square" strokeLinejoin="miter" />
    </svg>
  );
}

/**
 * The wordmark. In the header it folds down to its first letter once the page scrolls
 * (the header sets `data-scrolled`): the letters dissolve from the end while the width glides shut.
 */
export function Logo({ className = "", collapsible = false }: { className?: string; collapsible?: boolean }) {
  const rest = BRAND.slice(1).split("");
  return (
    <span className={`site-logo ${className}`} data-collapsible={collapsible || undefined}>
      <span>{BRAND.slice(0, 1)}</span>
      <span className="site-logo-rest"><span>
        {rest.map((ch, i) => <span key={i} className="site-logo-letter" style={{ "--i": i, "--n": rest.length } as React.CSSProperties}>{ch}</span>)}
      </span></span>
    </span>
  );
}
