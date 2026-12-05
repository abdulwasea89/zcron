"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "@/components/SiteLink";
import { Logo } from "@/components/public/Logo";
import { BRAND } from "@/lib/site";

/**
 * Navigation below `lg`. The panel is a full-screen dialog rendered on <body>, so the header's
 * scroll transform can't clip it and the page behind it can't scroll.
 */
export function MobileMenu({ links, signedIn }: { links: { href: string; label: string }[]; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!open) return;
    const trigger = button.current;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    first.current?.focus();
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      trigger?.focus({ preventScroll: true });
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="lg:hidden">
      <button ref={button} type="button" className="site-menu-button" aria-expanded={open} aria-controls={id} aria-label="Open menu" onClick={() => setOpen(true)}>
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
          <path d="M3 7.5h16M3 11h16M3 14.5h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
        </svg>
      </button>
      {open && createPortal(
        <div id={id} role="dialog" aria-modal="true" aria-label={`${BRAND} menu`} className="site-menu">
          <div className="site-menu-bar">
            <Link href="/" onClick={close} aria-label={`${BRAND} home`}><Logo /></Link>
            <button type="button" className="site-menu-button" aria-label="Close menu" onClick={close}>
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
                <path d="M5 5l12 12M17 5L5 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
              </svg>
            </button>
          </div>
          <nav aria-label="Main" className="site-menu-links">
            {links.map((l, i) => (
              <Link key={l.href} ref={i === 0 ? first : undefined} href={l.href} onClick={close} className="site-menu-link" style={{ "--i": i } as React.CSSProperties}>
                <span className="site-menu-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>{l.label}
              </Link>
            ))}
          </nav>
          <div className="site-menu-actions">
            {signedIn ? <Link href="/app" onClick={close}>Open dashboard</Link> : (
              <>
                <Link href="/login" onClick={close}>Log in</Link>
                <Link href="/register" onClick={close}>Register your gym</Link>
              </>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
