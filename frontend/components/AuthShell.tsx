import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/public/Logo";
import { BRAND } from "@/lib/site";

type AuthShellProps = {
  children: ReactNode;
  eyebrow?: string;
  title: string;
  description?: string;
  footer?: ReactNode;
  wide?: boolean;
};

/**
 * Split auth layout: a textured brand panel on the left (desktop only) and the
 * form on the right with a way back to the landing page.
 */
export function AuthShell({ children, eyebrow, title, description, footer, wide }: AuthShellProps) {
  return (
    <main className="auth-shell">
      <div className={`auth-frame${wide ? " auth-frame-wide" : ""}`}>
        <section className="auth-brand-panel" aria-label={`About ${BRAND}`}>
          <div className="auth-mesh-tint" aria-hidden="true" />
          <div className="auth-mesh" aria-hidden="true" />
          <div className="auth-brand-panel-inner">
            <div className="auth-brand-center">
              <LogoMark className="auth-brand-mark" />
              <p>Run your whole gym<br />on {BRAND}.</p>
            </div>
          </div>
        </section>

        <section className="auth-form-panel">
          <div className="auth-form-panel-inner">
            <Link href="/" className="auth-home">
              <span aria-hidden="true">←</span> Home
            </Link>

            <div className="auth-mobile-brand">
              <LogoMark className="auth-brand-mark" />
            </div>

            <header className="auth-heading">
              {eyebrow && <p className="auth-eyebrow">{eyebrow}</p>}
              <h1>{title}</h1>
              {description && <p className="auth-heading-desc">{description}</p>}
            </header>

            {children}

            {footer && <footer className="auth-footer">{footer}</footer>}
          </div>
        </section>
      </div>
    </main>
  );
}
