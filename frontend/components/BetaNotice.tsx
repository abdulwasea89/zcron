import Link from "next/link";
import type { BetaFeature } from "@/lib/beta";

/* Rendered in place of a feature that is built but not published yet. The
   route still exists (old links and bookmarks land somewhere sensible), but
   nothing on it can be used until the feature ships. */
export function BetaNotice({ feature }: { feature: BetaFeature }) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center py-20 text-center">
      <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-violet-border bg-violet-soft text-violet">
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23-.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
        </svg>
      </span>
      <span className="mb-3 rounded-full border border-violet-border bg-violet-soft px-2.5 py-0.5 text-[11px] font-medium text-violet">
        Beta · not published yet
      </span>
      <h1 className="text-[22px] font-semibold tracking-tight text-foreground">{feature.label}</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{feature.description}.</p>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">
        This tool is still in beta and isn&apos;t available for workspaces yet. We&apos;ll switch it on here when it ships.
      </p>
      <Link
        href="/app"
        className="mt-6 inline-flex h-8 items-center justify-center rounded-md border border-foreground/15 bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-foreground/[0.04]"
      >
        Back to dashboard
      </Link>
    </div>
  );
}
