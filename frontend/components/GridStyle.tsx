"use client";

import { useEffect, useState } from "react";

const KEY = "zcron-grid-ui";
const EVENT = "zcron-grid-ui-change";

/** Inline, runs before paint so the workspace never flashes the wrong style. Grid is on unless it was switched off. */
export const GRID_BOOT_SCRIPT = `try{document.documentElement.dataset.grid=localStorage.getItem("${KEY}")==="off"?"off":"on"}catch(e){document.documentElement.dataset.grid="on"}`;

export function useGridStyle(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const read = () => setOn(document.documentElement.dataset.grid !== "off");
    read();
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, []);
  const set = (value: boolean) => {
    try { localStorage.setItem(KEY, value ? "on" : "off"); } catch { /* storage unavailable: still applies for this visit */ }
    document.documentElement.dataset.grid = value ? "on" : "off";
    window.dispatchEvent(new Event(EVENT));
  };
  return [on, set];
}

/** Applies the saved choice after hydration, so a changed value in another tab is picked up on load. */
export function GridStyleSync() {
  useEffect(() => {
    try { document.documentElement.dataset.grid = localStorage.getItem(KEY) === "off" ? "off" : "on"; } catch { /* default on */ }
    return () => { delete document.documentElement.dataset.grid; };
  }, []);
  return null;
}
