"use client";
import { useEffect } from "react";
import { motion, stagger, useAnimate } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Aceternity Text Generate Effect: words resolve out of a blur one after another.
 * The full sentence is always in the DOM (and in `aria-label`), so crawlers and screen readers get it at once.
 */
export const TextGenerateEffect = ({
  words, className, filter = true, duration = 0.6,
}: { words: string; className?: string; filter?: boolean; duration?: number }) => {
  const [scope, animate] = useAnimate();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      animate("span", { opacity: 1, filter: "none" }, { duration: 0 });
      return;
    }
    animate("span", { opacity: 1, filter: "blur(0px)" }, { duration, delay: stagger(0.08) });
  }, [animate, duration]);

  return (
    <p className={cn("text-pretty", className)} aria-label={words}>
      <motion.span ref={scope} aria-hidden="true" className="inline">
        {words.split(" ").map((word, idx) => (
          <motion.span key={word + idx} className="inline-block opacity-0" style={{ filter: filter ? "blur(8px)" : "none" }}>
            {word}&nbsp;
          </motion.span>
        ))}
      </motion.span>
    </p>
  );
};
