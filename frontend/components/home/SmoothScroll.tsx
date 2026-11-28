"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger);

/**
 * Smooth wheel scrolling, clocked by GSAP so scroll-linked motion stays in step.
 * Touch stays native. Same-page section links are handled here, so the URL gets
 * exactly one hash however many times a link is clicked.
 */
export function SmoothScroll() {
  useEffect(() => {
    let lenis: Lenis | null = null;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      lenis = new Lenis();
      const tick = (seconds: number) => lenis?.raf(seconds * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      return () => {
        gsap.ticker.remove(tick);
        gsap.ticker.lagSmoothing(500, 33); // GSAP's default
        lenis?.destroy();
        lenis = null;
      };
    });

    // Capture phase, so this runs before Next's Link handler and replaces it for in-page jumps.
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;

      event.preventDefault();
      event.stopPropagation();
      history.replaceState(history.state, "", url.hash);
      if (lenis) lenis.scrollTo(target);
      else target.scrollIntoView();
    };
    document.addEventListener("click", onClick, true);

    return () => {
      document.removeEventListener("click", onClick, true);
      media.revert();
    };
  }, []);

  return null;
}
