"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/SiteLink";
import { Check, Clock, MapPin } from "lucide-react";
import { StepDialog } from "@/components/StepDialog";
import { Alert, Input, Select } from "@/components/ui";
import type { SaasTier } from "@/lib/types";
import { userMessage, safeDetail } from "@/lib/errors";

const TIERS: { value: SaasTier; label: string; price: number; detail: string; features: string[] }[] = [
  { value: "starter", label: "Starter", price: 29, detail: "For a new or small gym", features: ["Up to 25 members", "Card and cash payments", "Classes and check-in"] },
  { value: "pro", label: "Pro", price: 79, detail: "For a gym with a full team", features: ["Up to 100 members", "Payroll and staff pay", "Everything in Starter"] },
];
const TIMEZONES = ["UTC", "US/Eastern", "US/Central", "US/Mountain", "US/Pacific", "Europe/London", "Europe/Berlin", "Asia/Dubai", "Asia/Karachi", "Asia/Kolkata"];
const CURRENCIES: [string, string][] = [["USD", "USD ($)"], ["EUR", "EUR (€)"], ["GBP", "GBP (£)"], ["PKR", "PKR (₨)"], ["AED", "AED (د.إ)"], ["INR", "INR (₹)"]];

/** Create another gym in three steps, with a live preview of the workspace. */
export function CreateGymDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [currency, setCurrency] = useState("USD");
  const [tier, setTier] = useState<SaasTier>("starter");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const initial = (name.trim() || "Y").slice(0, 1).toUpperCase();
  const plan = TIERS.find((t) => t.value === tier)!;
  const localTime = (() => {
    try { return new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: timezone.replace("US/", "America/").replace("America/Eastern", "America/New_York").replace("America/Central", "America/Chicago").replace("America/Mountain", "America/Denver").replace("America/Pacific", "America/Los_Angeles") }); }
    catch { return ""; }
  })();

  async function create() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/create-gym", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ details: { name: name.trim(), address: address.trim() || null, timezone, default_currency: currency }, tier }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(safeDetail(data, "Couldn't create the gym"));
      onClose();
      router.push("/app");
      router.refresh();
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const steps = {
    1: { title: "Create a new gym", description: "Name it and add where it is. You can change both later.", primary: "Continue", disabled: name.trim().length < 2 },
    2: { title: "Time and money", description: "Dates, reports and prices use these.", primary: "Continue", disabled: false },
    3: { title: "Choose a plan", description: "The workspace unlocks once the first payment succeeds.", primary: "Create gym and continue", disabled: false },
  }[step as 1 | 2 | 3];

  return (
    <StepDialog
      open
      onClose={onClose}
      step={step}
      total={3}
      onBack={() => setStep((s) => Math.max(1, s - 1))}
      title={steps.title}
      description={steps.description}
      primary={steps.primary}
      primaryDisabled={steps.disabled}
      primaryLoading={loading}
      onPrimary={() => (step < 3 ? setStep(step + 1) : void create())}
      preview={
        <div className="w-[360px] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--popover)] shadow-[0_24px_48px_-24px_rgba(0,0,0,.45)]">
          <div className="flex items-center gap-3 border-b border-[var(--border)] p-4">
            <span className="sheet-modal-tile size-10 text-base">{initial}</span>
            <div className="min-w-0">
              <p className="truncate text-[14px] font-medium text-foreground">{name.trim() || "Your gym"}</p>
              <p className="flex items-center gap-1 truncate text-[12px] text-muted-foreground"><MapPin className="size-3" />{address.trim() || "Address"}</p>
            </div>
          </div>
          <dl className="space-y-2.5 p-4 text-[12px]">
            <div className="flex items-center justify-between"><dt className="text-muted-foreground">Timezone</dt><dd className="flex items-center gap-1.5 text-foreground">{step >= 2 ? <><Clock className="size-3" />{timezone}{localTime && <span className="text-muted-foreground">· {localTime}</span>}</> : <span className="block h-1.5 w-20 rounded-full bg-foreground/10" />}</dd></div>
            <div className="flex items-center justify-between"><dt className="text-muted-foreground">Currency</dt><dd className="text-foreground">{step >= 2 ? currency : <span className="block h-1.5 w-12 rounded-full bg-foreground/10" />}</dd></div>
            <div className="flex items-center justify-between"><dt className="text-muted-foreground">Plan</dt><dd className="text-foreground">{step >= 3 ? `${plan.label} · $${plan.price}/mo` : <span className="block h-1.5 w-16 rounded-full bg-foreground/10" />}</dd></div>
          </dl>
          {step >= 3 && (
            <ul className="space-y-1.5 border-t border-[var(--border)] p-4 text-[12px] text-foreground">
              {plan.features.map((f) => <li key={f} className="flex items-center gap-2"><Check className="size-3.5 text-success" />{f}</li>)}
            </ul>
          )}
        </div>
      }
    >
      {error && <div className="mb-4"><Alert onDismiss={() => setError("")}>{error}</Alert></div>}
      {step === 1 && (
        <div className="space-y-5">
          <Input label="Gym name" labelVariant="sentence" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Downtown Yoga" />
          <Input label="Address" labelVariant="sentence" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, city, country" />
        </div>
      )}
      {step === 2 && (
        <div className="grid grid-cols-2 gap-4">
          <Select label="Timezone" labelVariant="sentence" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
            {TIMEZONES.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>
          <Select label="Currency" labelVariant="sentence" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </div>
      )}
      {step === 3 && (
        <div className="space-y-2.5">
          {TIERS.map((t) => {
            const on = tier === t.value;
            return (
              <button key={t.value} type="button" aria-pressed={on} onClick={() => setTier(t.value)} className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors ${on ? "border-foreground" : "border-[var(--border)] hover:border-foreground/30"}`}>
                <span className={`grid size-4 shrink-0 place-items-center rounded-full border ${on ? "border-foreground" : "border-foreground/30"}`} aria-hidden="true">{on && <span className="size-2 rounded-full bg-foreground" />}</span>
                <span className="min-w-0 flex-1"><span className="block text-[14px] font-medium text-foreground">{t.label}</span><span className="block text-[12px] text-muted-foreground">{t.detail}</span></span>
                <span className="text-right"><span className="block text-[15px] font-medium tabular-nums text-foreground">${t.price}</span><span className="block text-[11px] text-muted-foreground">per month</span></span>
              </button>
            );
          })}
          <p className="pt-1 text-xs text-muted-foreground">Need more than 100 members? <Link href="/contact" className="text-foreground underline-offset-4 hover:underline">Talk to us</Link> about Enterprise. Confirm your details before continuing to Stripe checkout.</p>
        </div>
      )}
    </StepDialog>
  );
}
