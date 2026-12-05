"use client";

import { useRef, type ReactNode } from "react";

/**
 * Pointer-driven 3D tilt with a moving glare, in the manner of Aceternity's
 * 3D Card Effect and Glare Card. No animation library; it only sets CSS variables.
 */
export function TiltCard({ children, className = "", label }: { children: ReactNode; className?: string; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--ry", `${((x - 0.5) * 16).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - y) * 16).toFixed(2)}deg`);
    el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
  };
  const reset = () => {
    const el = ref.current;
    if (!el) return;
    ["--rx", "--ry"].forEach((v) => el.style.setProperty(v, "0deg"));
    el.style.setProperty("--gx", "50%");
    el.style.setProperty("--gy", "30%");
  };

  return (
    <div className="home-tilt-stage" onPointerMove={move} onPointerLeave={reset}>
      <div ref={ref} className={`home-tilt ${className}`} role="img" aria-label={label}>
        {children}
        <span className="home-tilt-glare" aria-hidden="true" />
      </div>
    </div>
  );
}
