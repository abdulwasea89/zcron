"use client";
import { useEffect, useState, type ReactNode } from "react";
import { motion, useScroll, useMotionValueEvent } from "motion/react";
import Link from "@/components/SiteLink";
import { cn } from "@/lib/utils";

/**
 * Aceternity Floating Navbar. A pill that drops in when you scroll back up, so the way
 * out of a long read is always one flick away. Hidden at the top, where the header is.
 */
export const FloatingNav = ({
  navItems,
  action,
  className,
}: {
  navItems: { name: string; link: string; icon?: ReactNode }[];
  action?: { name: string; shortName?: string; link: string };
  className?: string;
}) => {
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState(false);
  // On phones the bar lives at the bottom, where the thumb is, and slides up instead of down.
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const q = window.matchMedia("(max-width: 39.99rem)");
    const sync = () => setPhone(q.matches);
    sync();
    q.addEventListener("change", sync);
    return () => q.removeEventListener("change", sync);
  }, []);

  useMotionValueEvent(scrollY, "change", (current) => {
    const previous = scrollY.getPrevious() ?? 0;
    if (current < 320) setVisible(false);
    else if (current < previous - 4) setVisible(true);
    else if (current > previous + 4) setVisible(false);
  });

  return (
    <motion.div
      initial={{ y: phone ? 80 : -80, opacity: 0 }}
      animate={{ y: visible ? 0 : phone ? 80 : -80, opacity: visible ? 1 : 0 }}
      transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
      aria-hidden={!visible}
      inert={!visible}
      className={cn("pointer-events-none fixed inset-x-0 bottom-0 z-[60] mx-auto flex px-0 pb-[env(safe-area-inset-bottom)] sm:bottom-auto sm:top-4 sm:max-w-fit sm:px-3 sm:pb-0", className)}
    >
      <nav aria-label="Quick navigation" className="pointer-events-auto flex w-full items-stretch justify-between border-t border-[var(--home-strong,var(--border))] bg-background/95 p-0 backdrop-blur-md sm:w-auto sm:items-center sm:justify-start sm:gap-1 sm:rounded-full sm:border sm:bg-background/85 sm:p-1.5">
        {navItems.map((item) => (
          <Link key={item.link} href={item.link} className="flex min-h-12 flex-1 items-center justify-center whitespace-nowrap px-2 text-[13px] font-medium sm:min-h-0 sm:flex-none sm:rounded-full sm:py-2 sm:text-sm text-muted-foreground transition-colors hover:bg-[var(--home-soft,var(--secondary))] hover:text-foreground sm:px-4">
            {item.icon && <span className="sm:hidden">{item.icon}</span>}
            <span className={item.icon ? "hidden sm:block" : ""}>{item.name}</span>
          </Link>
        ))}
        {action && (
          <>
            <span className="my-3 w-px sm:mx-1 sm:my-0 sm:h-5 sm:w-px bg-[var(--home-strong,var(--border))]" aria-hidden="true" />
            <Link href={action.link} className="flex min-h-12 flex-1 items-center justify-center whitespace-nowrap bg-foreground px-2 text-[13px] font-medium text-background transition-opacity hover:opacity-85 sm:min-h-0 sm:flex-none sm:rounded-full sm:px-4 sm:py-2 sm:text-sm">
              <span className="sm:hidden">{action.shortName ?? action.name}</span><span className="hidden sm:inline">{action.name}</span>
            </Link>
          </>
        )}
      </nav>
    </motion.div>
  );
};
