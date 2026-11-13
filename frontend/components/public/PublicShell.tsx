import Link from "next/link";
import type { ReactNode } from "react";
import { BRAND, SUPPORT_EMAIL } from "@/lib/site";

const NAV = [
  { href: "/#features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact" },
];

const LEGAL = [
  { href: "/pricing", label: "Pricing" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/refund-policy", label: "Refunds" },
  { href: "/contact", label: "Contact" },
];

/** Frame for the logged-out marketing and legal pages. */
export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-6 px-5 lg:px-10">
          <Link href="/" className="font-display text-2xl leading-none tracking-tight">
            {BRAND}
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 sm:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="inline-flex h-8 items-center rounded-full bg-brand px-3.5 text-sm font-medium text-brand-foreground transition hover:brightness-110"
            >
              Register your gym
            </Link>
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-5 py-10 sm:flex-row sm:items-start sm:justify-between lg:px-10">
          <div className="max-w-xs">
            <p className="font-display text-xl tracking-tight">{BRAND}</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Memberships, payments, staff, and payroll for independent gyms, on the web and on your phone.
            </p>
            {SUPPORT_EMAIL && (
              <a href={`mailto:${SUPPORT_EMAIL}`} className="mt-3 inline-block text-sm text-foreground underline-offset-4 hover:underline">
                {SUPPORT_EMAIL}
              </a>
            )}
          </div>
          <nav aria-label="Legal and support" className="flex flex-wrap gap-x-5 gap-y-2">
            {LEGAL.map((item) => (
              <Link key={item.href} href={item.href} className="text-sm text-muted-foreground hover:text-foreground">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="mx-auto max-w-[1240px] px-5 pb-8 text-xs text-muted-foreground lg:px-10">
          © {new Date().getFullYear()} {BRAND}
        </div>
      </footer>
    </div>
  );
}

/** Shared layout for long-form legal and policy pages. */
export function LegalPage({
  title,
  updated,
  intro,
  children,
}: {
  title: string;
  updated: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <PublicShell>
      <article className="mx-auto max-w-[72ch] px-5 py-14 lg:py-20">
        <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          Last updated {updated}
        </p>
        <h1 className="mt-3 text-[26px] font-semibold leading-[33px] tracking-tight lg:text-[32px] lg:leading-10">
          {title}
        </h1>
        <div className="mt-4 text-base leading-7 text-muted-foreground">{intro}</div>
        <div className="legal-prose mt-10">{children}</div>
      </article>
    </PublicShell>
  );
}
