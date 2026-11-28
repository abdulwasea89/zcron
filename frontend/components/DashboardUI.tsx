"use client";

import { useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui";
import { WorkspaceAction } from "@/components/WorkspaceAction";

export function DashboardRetry({ children = "This section couldn’t load." }: { children?: ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className="dash-retry" role="status">
      <span>{children}</span>
      <Button variant="secondary" loading={pending} onClick={() => startTransition(() => router.refresh())}>
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        {pending ? "Retrying…" : "Retry"}
      </Button>
    </div>
  );
}

export function DashboardEmptyState({
  title,
  children,
  href,
  action,
}: {
  icon?: ReactNode;
  title: string;
  children: ReactNode;
  href: string;
  action: string;
}) {
  return (
    <div className="dash-empty">
      <h3>{title}</h3>
      <p>{children}</p>
      <WorkspaceAction href={href} className="dash-action dash-action-secondary">
        {action}
      </WorkspaceAction>
    </div>
  );
}
