"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import Link from "@/components/SiteLink";
import { cn } from "@/lib/utils";

export type HoverItem = { title: string; description: string; link: string; tag?: string; meta?: string };

/** Aceternity Card Hover Effect: one soft highlight that glides between cards as you move across them. */
export const HoverEffect = ({ items, className }: { items: HoverItem[]; className?: string }) => {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <div className={cn("grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3", className)} onMouseLeave={() => setHovered(null)}>
      {items.map((item, idx) => (
        <Link
          href={item.link}
          key={item.link}
          className="group relative block h-full p-2"
          onMouseEnter={() => setHovered(idx)}
          onFocus={() => setHovered(idx)}
          onBlur={() => setHovered(null)}
        >
          <AnimatePresence>
            {hovered === idx && (
              <motion.span
                layoutId="blog-hover-bg"
                className="absolute inset-0 block bg-[var(--home-soft,var(--secondary))]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: 0.15 } }}
                exit={{ opacity: 0, transition: { duration: 0.15, delay: 0.1 } }}
              />
            )}
          </AnimatePresence>
          <article className="relative z-10 flex h-full flex-col border border-[var(--home-line,var(--border))] bg-background p-6 transition-colors group-hover:border-[var(--home-strong,var(--border))]">
            <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
              {item.tag && <span className="font-mono uppercase tracking-wider text-brand">{item.tag}</span>}
              {item.meta && <span>{item.meta}</span>}
            </div>
            <h3 className="mt-6 text-balance text-xl font-medium leading-snug tracking-tight text-foreground">{item.title}</h3>
            <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground">{item.description}</p>
            <span className="mt-auto flex items-center gap-1.5 pt-6 text-sm font-medium text-foreground">
              Read <ArrowUpRight size={15} className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </article>
        </Link>
      ))}
    </div>
  );
};
