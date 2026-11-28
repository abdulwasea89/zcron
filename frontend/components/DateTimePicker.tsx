"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight, Clock } from "lucide-react";

/**
 * The app's own date, date-and-time and time picker, used instead of the
 * browser's: the native one can't be themed and its popup lands wherever the
 * browser decides. Values use the same strings as the native inputs
 * ("2026-11-27", "2026-11-27T18:00", "18:00"), so callers don't change.
 */
export type DateTimeMode = "date" | "datetime-local" | "time";

type Props = {
  mode: DateTimeMode;
  value: string;
  onValueChange: (value: string) => void;
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
  name?: string;
  id?: string;
  placeholder?: string;
  invalid?: boolean;
  size?: "md" | "sm";
  className?: string;
  "aria-label"?: string;
};

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTH_FMT = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const DATE_FMT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const DAY_LABEL_FMT = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

const pad = (n: number) => String(n).padStart(2, "0");
const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function parseDate(key: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(key);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

function splitValue(mode: DateTimeMode, value: string): { date: string; time: string } {
  if (mode === "time") return { date: "", time: value.slice(0, 5) };
  if (mode === "date") return { date: value.slice(0, 10), time: "" };
  const [date = "", time = ""] = value.split("T");
  return { date, time: time.slice(0, 5) };
}

function timeLabel(time: string): string {
  const [h, m] = time.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return time;
  const hour = h % 12 || 12;
  return `${hour}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;
}

/** Time for a freshly picked day: the next whole hour if it's today, else 9 AM. */
function defaultTime(day: string): string {
  const now = new Date();
  if (day !== dateKey(now) || now.getHours() >= 23) return "09:00";
  return `${pad(now.getHours() + 1)}:00`;
}

/** Every 15 minutes, plus the current value if it falls between slots. */
function timeSlots(current: string): string[] {
  const slots: string[] = [];
  for (let h = 0; h < 24; h++) for (let m = 0; m < 60; m += 15) slots.push(`${pad(h)}:${pad(m)}`);
  if (current && !slots.includes(current)) slots.push(current);
  return slots.sort();
}

/** Calendar cells for a month: leading days from the previous month, then 6 rows. */
function monthCells(view: Date): Date[] {
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const start = new Date(first);
  start.setDate(first.getDate() - first.getDay());
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

/**
 * Where to mount the popup. Inside a modal sheet or dialog it must live in that
 * dialog, or the dialog treats a click in it as "outside" and closes. Returns
 * the container and whether it creates a containing block for `position:
 * fixed` (a transform, filter or backdrop-filter does), so coordinates can be
 * made relative to it.
 */
function popupHost(trigger: HTMLElement): { host: HTMLElement; offset: { left: number; top: number } } {
  const host = (trigger.closest('[role="dialog"], [role="alertdialog"]') as HTMLElement | null) ?? document.body;
  if (host === document.body) return { host, offset: { left: 0, top: 0 } };
  const style = getComputedStyle(host);
  const contains =
    style.transform !== "none" || style.filter !== "none" || style.backdropFilter !== "none" ||
    (style as CSSStyleDeclaration & { webkitBackdropFilter?: string }).webkitBackdropFilter !== undefined &&
      (style as CSSStyleDeclaration & { webkitBackdropFilter?: string }).webkitBackdropFilter !== "none" ||
    style.contain.includes("paint") || style.willChange.includes("transform");
  if (!contains) return { host, offset: { left: 0, top: 0 } };
  const r = host.getBoundingClientRect();
  return { host, offset: { left: r.left, top: r.top } };
}

export function DateTimePicker({
  mode,
  value,
  onValueChange,
  min,
  max,
  required,
  disabled,
  name,
  id,
  placeholder,
  invalid,
  size = "md",
  className,
  "aria-label": ariaLabel,
}: Props) {
  const { date, time } = splitValue(mode, value);
  const selectedDate = parseDate(date);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<Date>(() => selectedDate ?? new Date());
  const [pos, setPos] = useState<{ left: number; top: number; host: HTMLElement } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const timeListRef = useRef<HTMLDivElement>(null);
  const centeredRef = useRef(false);
  const popupId = useId();

  const minDate = min ? parseDate(min) : null;
  const maxDate = max ? parseDate(max) : null;
  const todayKey = dateKey(new Date());
  const cells = monthCells(view);
  const slots = timeSlots(time);
  const showCalendar = mode !== "time";
  const showTime = mode !== "date";
  const width = showCalendar && showTime ? 404 : showCalendar ? 292 : 176;

  function emit(nextDate: string, nextTime: string) {
    if (mode === "date") onValueChange(nextDate);
    else if (mode === "time") onValueChange(nextTime);
    else if (nextDate) onValueChange(`${nextDate}T${nextTime || defaultTime(nextDate)}`);
  }

  function place() {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const r = trigger.getBoundingClientRect();
    const height = popupRef.current?.offsetHeight ?? 360;
    const w = Math.min(width, window.innerWidth - 16);
    const below = r.bottom + 6 + height <= window.innerHeight;
    const top = below || r.top - 6 - height < 8 ? r.bottom + 6 : r.top - 6 - height;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
    const { host, offset } = popupHost(trigger);
    setPos({ left: left - offset.left, top: top - offset.top, host });
  }

  useLayoutEffect(() => {
    if (!open) return;
    place();
    // A second pass once the popup has its real height.
    const frame = requestAnimationFrame(place);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || popupRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    };
    // Follow the field when the page or a panel scrolls, but not when the
    // popup's own time list scrolls.
    const onScroll = (e: Event) => {
      if (popupRef.current?.contains(e.target as Node)) return;
      place();
    };
    window.addEventListener("resize", place);
    window.addEventListener("scroll", onScroll, true);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", onScroll, true);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Bring the chosen time (or 9 AM) into view once, when the list first appears.
  // After that the list scrolls freely.
  useEffect(() => {
    if (!open) { centeredRef.current = false; return; }
    if (!showTime || centeredRef.current) return;
    const list = timeListRef.current;
    if (!list) return;
    centeredRef.current = true;
    const target = list?.querySelector<HTMLElement>(`[data-time="${time || "09:00"}"]`);
    if (list && target) list.scrollTop = target.offsetTop - list.clientHeight / 2 + target.offsetHeight / 2;
  }, [open, showTime, time, pos]);

  function close() {
    triggerRef.current?.focus();
    setOpen(false);
  }

  function toggle() {
    if (disabled) return;
    if (!open) setView(selectedDate ?? new Date());
    setOpen((o) => !o);
  }

  function outOfRange(d: Date) {
    const key = dateKey(d);
    return (!!minDate && key < dateKey(minDate)) || (!!maxDate && key > dateKey(maxDate));
  }

  function pickDay(d: Date) {
    emit(dateKey(d), time);
    if (mode === "date") close();
  }

  function onGridKey(e: React.KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step) return;
    e.preventDefault();
    const base = selectedDate ?? new Date();
    const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + step);
    if (outOfRange(next)) return;
    emit(dateKey(next), time);
    setView(next);
    requestAnimationFrame(() =>
      popupRef.current?.querySelector<HTMLButtonElement>(`[data-day="${dateKey(next)}"]`)?.focus(),
    );
  }

  const display =
    mode === "time"
      ? time ? timeLabel(time) : ""
      : selectedDate
        ? `${DATE_FMT.format(selectedDate)}${mode === "datetime-local" && time ? ` · ${timeLabel(time)}` : ""}`
        : "";
  const Icon = mode === "time" ? Clock : CalendarDays;

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popupId : undefined}
        aria-label={ariaLabel}
        onClick={toggle}
        className={[
          "flex w-full items-center justify-between gap-2 rounded-md border bg-card text-left text-foreground",
          "transition-colors duration-150 focus:outline-none focus-visible:ring-2",
          size === "sm" ? "h-8 px-3 text-[12px]" : "h-9 px-3.5 text-sm",
          invalid
            ? "border-danger focus-visible:ring-danger/20"
            : open
              ? "border-brand ring-2 ring-brand/20"
              : "border-foreground/20 hover:border-foreground/35 focus-visible:border-brand focus-visible:ring-brand/20",
          "disabled:cursor-not-allowed disabled:opacity-40",
          className ?? "",
        ].join(" ")}
      >
        <span className={`truncate tabular-nums ${display ? "" : "text-muted-foreground"}`}>
          {display || placeholder || (mode === "time" ? "Pick a time" : mode === "date" ? "Pick a date" : "Pick a date and time")}
        </span>
        <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>

      {/* Keeps native form behaviour: `required`, `name` and the browser's own
          "please fill out this field" message, pointed at the field. */}
      <input
        tabIndex={-1}
        aria-hidden="true"
        name={name}
        required={required}
        value={value}
        onChange={() => {}}
        onFocus={() => triggerRef.current?.focus()}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px w-full opacity-0"
      />

      {open && pos &&
        createPortal(
          <div
            ref={popupRef}
            id={popupId}
            role="dialog"
            aria-label={mode === "time" ? "Choose a time" : "Choose a date"}
            style={{ position: "fixed", left: pos.left, top: pos.top, width: `min(${width}px, calc(100vw - 16px))` }}
            className="glass z-[230] flex animate-pop-in overflow-hidden rounded-xl border p-0 text-foreground"
          >
            {showCalendar && (
              <div className="w-[292px] max-w-full shrink-0 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}
                    className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.07] hover:text-foreground"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <p className="text-sm font-medium" aria-live="polite">{MONTH_FMT.format(view)}</p>
                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}
                    className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.07] hover:text-foreground"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="grid grid-cols-7 text-center text-[11px] text-muted-foreground" aria-hidden="true">
                  {WEEKDAYS.map((d) => <span key={d} className="py-1">{d}</span>)}
                </div>
                <div role="grid" className="grid grid-cols-7 gap-0.5" onKeyDown={onGridKey}>
                  {cells.map((d) => {
                    const key = dateKey(d);
                    const inMonth = d.getMonth() === view.getMonth();
                    const selected = key === date;
                    const today = key === todayKey;
                    const off = outOfRange(d);
                    return (
                      <button
                        key={key}
                        type="button"
                        data-day={key}
                        role="gridcell"
                        aria-selected={selected}
                        aria-label={DAY_LABEL_FMT.format(d)}
                        aria-current={today ? "date" : undefined}
                        disabled={off}
                        tabIndex={selected || (!date && today) ? 0 : -1}
                        onClick={() => pickDay(d)}
                        className={[
                          "flex h-9 items-center justify-center rounded-md text-sm tabular-nums transition-colors",
                          selected
                            ? "bg-brand font-medium text-brand-foreground"
                            : today
                              ? "font-medium text-brand ring-1 ring-inset ring-brand/50 hover:bg-foreground/[0.07]"
                              : inMonth
                                ? "text-foreground hover:bg-foreground/[0.07]"
                                : "text-muted-foreground/60 hover:bg-foreground/[0.05]",
                          "disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent",
                        ].join(" ")}
                      >
                        {d.getDate()}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-foreground/10 pt-2">
                  {!required ? (
                    <button
                      type="button"
                      onClick={() => { onValueChange(""); close(); }}
                      className="rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Clear
                    </button>
                  ) : <span />}
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      if (!outOfRange(now)) { emit(dateKey(now), time); setView(now); }
                      if (mode === "date") close();
                    }}
                    className="rounded-md px-2 py-1 text-xs font-medium text-brand transition-colors hover:bg-foreground/[0.07]"
                  >
                    Today
                  </button>
                </div>
              </div>
            )}

            {showTime && (
              <div className={`flex min-w-0 flex-1 flex-col ${showCalendar ? "border-l border-foreground/10" : ""}`}>
                <p className="px-3 pb-1 pt-4 text-xs text-muted-foreground">Time</p>
                <div ref={timeListRef} role="listbox" aria-label="Time" className="max-h-[300px] flex-1 overflow-y-auto overscroll-contain px-1.5 pb-2">
                  {slots.map((t) => {
                    const selected = t === time;
                    return (
                      <button
                        key={t}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        data-time={t}
                        onClick={() => {
                          emit(date || (mode === "time" ? "" : todayKey), t);
                          close();
                        }}
                        className={[
                          "flex h-8 w-full items-center rounded-md px-2.5 text-sm tabular-nums transition-colors",
                          selected ? "bg-brand font-medium text-brand-foreground" : "text-foreground hover:bg-foreground/[0.07]",
                        ].join(" ")}
                      >
                        {timeLabel(t)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>,
          pos.host,
        )}
    </div>
  );
}
