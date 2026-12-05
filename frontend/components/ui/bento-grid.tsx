import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Aceternity Bento Grid, restyled to the site's rails: square cells that share one border. */
export const BentoGrid = ({ className, children }: { className?: string; children?: ReactNode }) => (
  <div className={cn("grid grid-cols-1 border-t border-[var(--home-line)] md:auto-rows-[19rem] md:grid-cols-3", className)}>
    {children}
  </div>
);

export const BentoGridItem = ({
  className, title, description, header, icon,
}: {
  className?: string;
  title?: ReactNode;
  description?: ReactNode;
  header?: ReactNode;
  icon?: ReactNode;
}) => (
  <div
    className={cn(
      "group/bento flex flex-col justify-between gap-4 border-b border-r border-[var(--home-line)] bg-background p-6 transition-colors duration-200 hover:bg-[var(--home-soft)] md:[&:nth-child(3n)]:border-r-0",
      className,
    )}
  >
    <div className="min-h-0 flex-1 overflow-hidden">{header}</div>
    <div>
      <h3 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-foreground">
        <span className="flex size-8 shrink-0 items-center justify-center border border-[var(--home-line)] text-brand">{icon}</span>
        {title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
    </div>
  </div>
);
