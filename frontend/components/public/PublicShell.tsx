import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { BRAND, SUPPORT_EMAIL } from "@/lib/site";
import { Logo } from "@/components/public/Logo";

const NAV = [
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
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

/**
 * Frame for the logged-out marketing and legal pages. `dark` pins the landing
 * page to the dark palette whatever theme is chosen; `signedIn` swaps the
 * log-in buttons for a way back to the dashboard.
 */
export function PublicShell({ children, dark = false, signedIn = false }: { children: ReactNode; dark?: boolean; signedIn?: boolean }) {
  return (
    <div className={`flex min-h-dvh flex-col bg-background text-foreground ${dark ? "dark landing" : ""}`}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm"
      >
        Skip to content
      </a>
      <Link
        href="/pricing"
        className="landing-announce group flex items-center justify-center gap-2 px-4 py-2 text-center text-[13px] text-foreground/90 transition-colors hover:text-foreground"
      >
        <span>Members pay your gym directly, into your own Stripe account. See pricing</span>
        <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-8 px-5 lg:px-8">
          <Link href="/" aria-label={`${BRAND} home`} className="shrink-0">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md px-3 py-1.5 text-[15px] text-foreground/80 transition-colors hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2.5">
            {signedIn ? (
              <Link
                href="/app"
                className="inline-flex h-9 items-center rounded-full bg-foreground px-4 text-sm font-medium text-background transition hover:opacity-90"
              >
                Open dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center rounded-full border border-foreground/30 px-4 text-sm font-medium transition-colors hover:border-foreground/70"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="hidden h-9 items-center rounded-full bg-foreground px-4 text-sm font-medium text-background transition hover:opacity-90 sm:inline-flex"
                >
                  Register your gym
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-5 py-10 sm:flex-row sm:items-start sm:justify-between lg:px-10">
          <div className="max-w-xs">
            <Logo />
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
        <div className="mx-auto max-w-[1280px] px-5 pb-8 text-xs text-muted-foreground lg:px-8">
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
