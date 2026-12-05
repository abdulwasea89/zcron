"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./ScrollHeader.module.css";

/** Keep navigation within reach without covering the page while reading. */
export function ScrollHeader({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const header = ref.current;
    if (!header) return;
    let previous = Math.max(0, window.scrollY);
    let travel = 0;
    let direction = 0;
    let frame = 0;
    header.dataset.scrolled = String(window.scrollY > 8);

    const update = () => {
      frame = 0;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const current = Math.min(maxScroll, Math.max(0, window.scrollY));
      header.dataset.scrolled = String(current > 8);
      const delta = current - previous;
      previous = current;
      if (current <= header.offsetHeight || header.contains(document.activeElement)) {
        header.dataset.hidden = "false";
        travel = 0;
        return;
      }
      if (!delta) return;
      const nextDirection = Math.sign(delta);
      travel = nextDirection === direction ? travel + Math.abs(delta) : Math.abs(delta);
      direction = nextDirection;
      // Ignore touchpad jitter and reveal sooner than we hide.
      if (travel >= (direction > 0 ? 16 : 8)) {
        header.dataset.hidden = String(direction > 0);
        travel = 0;
      }
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  return <header ref={ref} className={styles.header} onFocusCapture={() => {
    if (ref.current) ref.current.dataset.hidden = "false";
  }}>{children}</header>;
}
