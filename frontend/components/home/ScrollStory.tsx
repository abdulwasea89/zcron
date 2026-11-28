"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

/**
 * Homepage motion, kept to three things: the headline rises once, content
 * arrives once as it scrolls in, and the money paths draw.
 * Everything is visible without this script or with reduced motion.
 */
export function ScrollStory({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", (context) => {
        const q = gsap.utils.selector(root);
        const below = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.9;
        const ease = "power3.out";

        // The one entrance on load: headline lines, then the front-desk screen.
        gsap.from(q("[data-desk]"), { opacity: 0, y: 12, duration: 0.5, delay: 0.25, ease });
        SplitText.create(q("[data-hero-title]"), {
          type: "lines",
          mask: "lines",
          linesClass: "landing-line",
          autoSplit: true,
          onSplit: (split) => gsap.from(split.lines, { yPercent: 100, duration: 0.5, stagger: 0.05, ease }),
        });

        // Money: each path draws once, then its destination and note appear.
        (q("[data-flow]") as Element[]).filter(below).forEach((flow) => {
          const part = gsap.utils.selector(flow);
          gsap
            .timeline({ defaults: { ease }, scrollTrigger: { trigger: flow, start: "top 80%", once: true } })
            .from(part("[data-flow-line]"), { scaleX: 0, duration: 0.7 })
            .from(part("[data-flow-end], [data-flow-body]"), { opacity: 0, y: 12, duration: 0.5 }, "-=0.3");
        });

        // Rows arrive once. Only ones still off screen are hidden.
        const rows = (q("[data-reveal]") as Element[]).filter(below);
        gsap.set(rows, { opacity: 0, y: 12 });
        ScrollTrigger.batch(rows, {
          start: "top 90%",
          once: true,
          onEnter: (batch) =>
            context.add(() => {
              gsap.to(batch, { opacity: 1, y: 0, duration: 0.4, stagger: 0.05, ease });
              const lines = batch.flatMap((row) => Array.from(row.querySelectorAll("[data-line]")));
              if (lines.length) gsap.from(lines, { scaleX: 0, duration: 0.7, stagger: 0.12, ease });
            }),
        });

      });
    },
    { scope: root },
  );

  return <div ref={root}>{children}</div>;
}
