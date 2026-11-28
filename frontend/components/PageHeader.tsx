"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { navForRole } from "@/components/Sidebar";

/** The nav icon for the current page, so the header bar reads like the sidebar. */
function pageIcon(pathname: string): string | null {
  const items = navForRole(undefined, undefined);
  const hit = items
    .filter((i) => i.href !== "/app" && (pathname === i.href || pathname.startsWith(i.href + "/")))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return hit?.icon ?? null;
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  const icon = pageIcon(usePathname() ?? "");
  return (
    <div className="page-header mb-6 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        {icon && (
          <svg className="page-header-icon hidden size-4 shrink-0 self-center text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={icon} />
          </svg>
        )}
        <h1 className="text-[length:var(--app-title-size,1.75rem)] font-medium leading-tight tracking-tight text-balance wrap-anywhere text-foreground">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 max-w-2xl text-base leading-6 wrap-anywhere text-muted-foreground">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}
