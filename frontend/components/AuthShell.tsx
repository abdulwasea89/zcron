import Link from "@/components/SiteLink";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/public/Logo";

type AuthShellProps = {
  children?: ReactNode;
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  footer?: ReactNode;
  aside?: ReactNode;
};

export function AuthShell({ children, eyebrow, title, description, footer, aside }: AuthShellProps) {
  return (
    <main className="min-h-dvh bg-background px-4 py-5 text-foreground sm:px-8 sm:py-8">
      <nav aria-label="Site" className="mx-auto flex max-w-[56rem] items-center justify-between gap-4 border-b border-border pb-3">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-brand"><Logo /></Link>
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to home
        </Link>
      </nav>

      <div className={`mx-auto mt-6 grid w-full max-w-md items-start gap-4 sm:mt-10 sm:gap-6 ${aside ? "md:max-w-[56rem] md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]" : ""}`}>
        <section aria-labelledby="auth-title" className="auth-card min-w-0 rounded-2xl border border-border bg-surface p-5 sm:p-8">
          <header className="mb-6">
            {eyebrow && <p className="mb-2 text-sm font-medium text-muted-foreground">{eyebrow}</p>}
            <h1 id="auth-title" className="text-[clamp(1.75rem,4vw,2.125rem)] font-semibold leading-tight tracking-tight">{title}</h1>
            {description && <p className="mt-2 text-base leading-6 text-muted-foreground wrap-anywhere">{description}</p>}
          </header>
          {children}
          {footer && <footer className="mt-5 border-t border-border pt-4 text-sm leading-5 text-muted-foreground">{footer}</footer>}
        </section>
        {aside}
      </div>
    </main>
  );
}
