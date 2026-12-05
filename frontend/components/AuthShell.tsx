import Link from "@/components/SiteLink";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { HeroBlocks } from "@/components/public/HeroBlocks";
import { Logo } from "@/components/public/Logo";
import { BRAND } from "@/lib/site";
import "@/app/site-frame.css";

type AuthShellProps = {
  children?: ReactNode;
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  footer?: ReactNode;
  aside?: ReactNode;
};

/** Account pages share the website's frame: header and footer lines meeting the rails, with the form and a side panel as flush cells. */
export function AuthShell({ children, eyebrow, title, description, footer, aside }: AuthShellProps) {
  return (
    <div className="site-frame auth-frame min-h-dvh bg-background text-foreground">
      <span className="auth-vline" data-pos="left" aria-hidden="true" />
      <span className="auth-vline" data-pos="mid" aria-hidden="true" />
      <span className="auth-vline" data-pos="right" aria-hidden="true" />
      <header>
        <div className="mx-auto flex h-16 items-center justify-between gap-4">
          <Link href="/" aria-label={`${BRAND} home`} className="inline-flex min-h-11 items-center"><Logo /></Link>
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft size={16} aria-hidden="true" /> Back to home
          </Link>
        </div>
      </header>

      <main id="main" className="auth-grid">
        <section aria-labelledby="auth-title" className="auth-main">
          <div className="auth-card min-w-0">
            <header className="mb-7">
              {eyebrow && <p className="mb-2 text-sm font-medium text-muted-foreground">{eyebrow}</p>}
              <h1 id="auth-title" className="text-[clamp(1.875rem,4vw,2.5rem)] font-semibold leading-tight tracking-tight">{title}</h1>
              {description && <p className="mt-2 text-base leading-6 text-muted-foreground wrap-anywhere">{description}</p>}
            </header>
            {children}
            {footer && <footer className="mt-6 border-t border-border pt-4 text-sm leading-5 text-muted-foreground">{footer}</footer>}
          </div>
        </section>
        <div className="auth-side">
          {aside && <div className="auth-side-body">{aside}</div>}
          <HeroBlocks />
        </div>
      </main>

      <footer>
        <div className="mx-auto">
          <div className="auth-foot-in">
            <span>© {new Date().getFullYear()} {BRAND}</span>
            <span className="flex gap-4"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/contact">Contact</Link></span>
          </div>
        </div>
      </footer>
    </div>
  );
}
