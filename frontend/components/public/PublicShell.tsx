import Link from "@/components/SiteLink";
import type { ReactNode } from "react";
import { BRAND, SUPPORT_EMAIL } from "@/lib/site";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ScrollHeader } from "@/components/public/ScrollHeader";
import { Logo } from "@/components/public/Logo";

const NAV = [
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact" },
];

const footerGroups = [
  { heading: "Product", links: [
    { href: "/#features", label: "Gym management" },
    { href: "/pricing", label: "Pricing" },
    { href: "/mobile", label: "Mobile app" },
    { href: "/about", label: `About ${BRAND}` },
  ] },
  { heading: "Getting started", links: [
    { href: "/getting-started", label: "Gym setup guide" },
    { href: "/payments-guide", label: "Gym payments guide" },
    { href: "/join", label: "Join a gym" },
    { href: "/redeem", label: "Accept a staff invite" },
    { href: "/redeem/member", label: "Accept a member invite" },
  ] },
  { heading: "Help", links: [
    { href: "/faq", label: "Frequently asked questions" },
    { href: "/contact", label: "Contact support" },
    { href: "/recover-codes", label: "Find your gym code" },
    { href: "/security", label: "Security" },
  ] },
  { heading: "Policies", links: [
    { href: "/policies", label: "All policies" },
    { href: "/privacy", label: "Privacy" },
    { href: "/terms", label: "Terms of service" },
    { href: "/refund-policy", label: "Refund policy" },
    { href: "/billing-policy", label: "Billing and subscriptions" },
    { href: "/acceptable-use", label: "Acceptable use" },
  ] },
];

/** Public pages share the workspace's selected palette. */
export function PublicShell({
  children,
  signedIn = false,
  announcement,
}: {
  children: ReactNode;
  signedIn?: boolean;
  announcement?: ReactNode;
}) {
  return (
    <div className="public-site flex min-h-dvh flex-col bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm"
      >
        Skip to content
      </a>
      {announcement}
      <ScrollHeader>
        <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-4 lg:gap-8 px-5 lg:px-8">
          <Link href="/" aria-label={`${BRAND} home`} className="shrink-0">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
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
                  className="inline-flex h-9 items-center px-2 text-sm font-medium text-foreground/80 transition-colors hover:text-foreground"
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
        <nav aria-label="Mobile main" className="flex gap-5 overflow-x-auto px-5 py-3 text-sm lg:hidden">
          {NAV.map((item) => <Link key={item.href} href={item.href} className="shrink-0 text-muted-foreground hover:text-foreground">{item.label}</Link>)}
        </nav>
      </ScrollHeader>

      <main id="main" tabIndex={-1} className="flex-1 scroll-mt-28 focus:outline-none">
        {children}
      </main>

      <footer className="bg-transparent">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="grid gap-8 border-t border-border py-10 lg:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] lg:py-12">
            <div>
              <Link href="/" aria-label={`${BRAND} home`} className="inline-flex"><Logo /></Link>
              {SUPPORT_EMAIL && (
                <a href={`mailto:${SUPPORT_EMAIL}`} className="mt-3 block break-all text-sm text-muted-foreground underline-offset-4 hover:underline">
                  {SUPPORT_EMAIL}
                </a>
              )}
            </div>
            <nav aria-label="Footer" className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
              {footerGroups.map(({ heading, links }) => (
                <div key={heading}>
                  <h2 className="mb-2 text-sm font-semibold">{heading}</h2>
                  <ul className="space-y-0.5">
                    {links.map(({ href, label }) => (
                      <li key={href}>
                        <Link href={href} className="inline-flex min-h-8 items-center py-1 text-sm leading-5 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                          {label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border py-4 text-xs text-muted-foreground">
            <span>© {new Date().getFullYear()} {BRAND}</span>
            <div className="flex items-center gap-3"><span>Appearance</span><ThemeToggle /></div>
          </div>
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
      <article className="mx-auto max-w-[80ch] px-5 py-14 lg:py-20">
        <Link href="/policies" className="mb-8 inline-block text-sm text-brand underline-offset-4 hover:underline">← All policies</Link>
        <p className="text-sm text-muted-foreground">
          Last updated {updated}
        </p>
        <h1 className="mt-3 text-4xl font-medium leading-tight tracking-tight lg:text-5xl">
          {title}
        </h1>
        <div className="mt-4 text-base leading-7 text-muted-foreground">{intro}</div>
        <div className="legal-prose mt-10">{children}</div>
      </article>
    </PublicShell>
  );
}
