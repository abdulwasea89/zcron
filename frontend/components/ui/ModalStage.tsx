"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Field = { label: string; value: string };

/** Short visible text of a label-like element, without any nested control. */
function labelText(el: Element | null | undefined): string {
  if (!el) return "";
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll("input, textarea, select, button, [role=combobox], p, small").forEach((n) => n.remove());
  return (clone.textContent || "").replace(/\s+/g, " ").trim();
}

/** Label text for a form control, whichever way the form labelled it. */
function labelFor(el: HTMLElement): string {
  const doc = el.ownerDocument;
  const tries: string[] = [];
  if (el.id) tries.push(labelText(doc.querySelector(`label[for="${CSS.escape(el.id)}"]`)));
  const labelledBy = el.getAttribute("aria-labelledby");
  if (labelledBy) tries.push(labelText(doc.getElementById(labelledBy.split(" ")[0])));
  // The shared Input wraps its control in a <label> whose first span is the
  // label and whose later spans are hints; take just the first.
  const wrap = el.closest("label");
  tries.push(labelText(wrap?.querySelector(":scope > span:first-child") ?? null), labelText(wrap));
  // A caption just before the control, or before one of its wrappers.
  let node: Element | null = el;
  for (let depth = 0; node && depth < 4 && !tries.some(Boolean); depth++) {
    let prev = node.previousElementSibling;
    while (prev && !/^(LABEL|SPAN|P|LEGEND|H3|H4|DIV)$/.test(prev.tagName)) prev = prev.previousElementSibling;
    if (prev && !prev.querySelector("input, textarea, select, [role=combobox]")) tries.push(labelText(prev));
    node = node.parentElement;
  }
  tries.push(el.getAttribute("aria-label") ?? "", el.getAttribute("placeholder") ?? "");
  const raw = tries.find((t) => t && t.length <= 60) ?? "";
  // A label element can also hold its hint ("Tax rate (%)Enter the rate…");
  // keep only the label, which ends where the glued hint sentence begins.
  return raw.split(/(?<=[a-z)%])(?=[A-Z][a-z])/)[0].replace(/\s*\*$/, "").trim().slice(0, 32);
}

function valueOf(el: HTMLElement): string {
  if (el instanceof HTMLInputElement) {
    if (el.type === "checkbox" || el.type === "radio") return el.checked ? "Yes" : "";
    if (el.type === "hidden" || el.type === "password") return "";
    return el.value;
  }
  if (el instanceof HTMLSelectElement) return el.selectedOptions[0]?.textContent?.trim() ?? el.value;
  if (el instanceof HTMLTextAreaElement) return el.value;
  // Custom selects and pickers show their current value as their text.
  const text = (el.textContent || "").replace(/\s+/g, " ").trim();
  return /^(pick a|select|choose)/i.test(text) ? "" : text;
}

/**
 * The create/edit modal's left half: a live card of what you're filling in,
 * read from the form beside it. With fewer than two fields it hides itself and
 * the modal stays single-column.
 */
export function ModalSplit({ children }: { children: ReactNode }) {
  const mainRef = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState("");
  const [fields, setFields] = useState<Field[]>([]);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    const read = () => {
      setTitle(main.querySelector("h2")?.textContent?.trim() ?? "");
      const controls = Array.from(main.querySelectorAll<HTMLElement>(
        'input:not([type=hidden]):not([type=file]):not([aria-hidden=true]), textarea, select, button[role="combobox"], button[aria-haspopup="dialog"], button[aria-haspopup="listbox"]',
      )).filter((el) => el.offsetParent !== null);
      setCount(controls.length);
      const seen = new Set<string>();
      const out: Field[] = [];
      for (const el of controls) {
        const label = labelFor(el);
        if (!label || seen.has(label)) continue;
        seen.add(label);
        out.push({ label, value: valueOf(el) });
      }
      setFields(out.slice(0, 8));
    };
    read();
    main.addEventListener("input", read);
    main.addEventListener("change", read);
    const mo = new MutationObserver(read);
    mo.observe(main, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["data-state", "aria-expanded", "data-placeholder", "value"] });
    return () => { main.removeEventListener("input", read); main.removeEventListener("change", read); mo.disconnect(); };
  }, []);

  const split = count >= 2;
  const headline = fields.find((f) => /name|title/i.test(f.label) && f.value)?.value;

  return (
    <div className={`sheet-modal-split ${split ? "is-split" : ""}`}>
      {split && (
        <div className="sheet-modal-stage" aria-hidden="true">
          <div className="sheet-modal-card">
            <div className="flex items-center gap-3">
              <span className="sheet-modal-tile">{(headline || title || "·").slice(0, 1).toUpperCase()}</span>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-medium text-foreground">{headline || title || "New record"}</p>
                <p className="truncate text-[12px] text-muted-foreground">{title}</p>
              </div>
            </div>
            <dl className="mt-4 border-t border-[var(--border)] pt-3">
              {fields.filter((f) => f.value !== headline).slice(0, 6).map((f) => (
                <div key={f.label} className="flex items-center justify-between gap-4 py-1.5 text-[12px]">
                  <dt className="shrink-0 text-muted-foreground">{f.label}</dt>
                  {f.value ? <dd className="truncate text-right text-foreground">{f.value}</dd> : <dd className="h-1.5 w-24 rounded-full bg-foreground/10" />}
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
      <div ref={mainRef} className="sheet-modal-main">{children}</div>
    </div>
  );
}
