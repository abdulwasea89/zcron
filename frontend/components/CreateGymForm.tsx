"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/SiteLink";
import { Alert, Button, Input, Select } from "@/components/ui";
import type { SaasTier } from "@/lib/types";
import { userMessage, safeDetail } from "@/lib/errors";

const TIERS: { value: SaasTier; label: string; price: string; members: string }[] = [
  { value: "starter", label: "Starter", price: "$29", members: "Up to 25 members" },
  { value: "pro", label: "Pro", price: "$79", members: "Up to 100 members · payroll" },
];

/** The new-workspace form, shared by the workspace-menu dialog and the
 *  /app/create-gym route. `onCancel` closes whichever shell holds it. */
export function CreateGymForm({ onCancel, onCreated }: { onCancel: () => void; onCreated?: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [currency, setCurrency] = useState("USD");
  const [tier, setTier] = useState<SaasTier>("starter");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) {
      setError("Gym name is required.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/create-gym", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          details: { name: name.trim(), address: address.trim() || null, timezone, default_currency: currency },
          tier,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(safeDetail(data, "Failed to create gym"));
      onCreated?.();
      router.push("/app");
      router.refresh();
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex h-full flex-col">
      {error && <Alert onDismiss={() => setError("")}>{error}</Alert>}
      <div className="space-y-5">
        <Input label="Gym name" labelVariant="sentence" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Downtown Yoga" autoFocus />
        <Input label="Address" labelVariant="sentence" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, city, country" />
        <div className="grid grid-cols-2 gap-4">
          <Select label="Timezone" labelVariant="sentence" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
            <option value="UTC">UTC</option>
            <option value="US/Eastern">US/Eastern</option>
            <option value="US/Central">US/Central</option>
            <option value="US/Mountain">US/Mountain</option>
            <option value="US/Pacific">US/Pacific</option>
            <option value="Europe/London">Europe/London</option>
            <option value="Europe/Berlin">Europe/Berlin</option>
            <option value="Asia/Dubai">Asia/Dubai</option>
            <option value="Asia/Karachi">Asia/Karachi</option>
            <option value="Asia/Kolkata">Asia/Kolkata</option>
          </Select>
          <Select label="Currency" labelVariant="sentence" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
            <option value="PKR">PKR (₨)</option>
            <option value="AED">AED (د.إ)</option>
            <option value="INR">INR (₹)</option>
          </Select>
        </div>
        <fieldset>
          <legend className="mb-1.5 block text-[13px] font-medium text-foreground">Plan</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {TIERS.map((t) => {
              const active = tier === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTier(t.value)}
                  className={`relative rounded-lg border p-4 text-left transition-colors ${
                    active ? "border-violet bg-violet-soft" : "border-[var(--border)] hover:border-foreground/25 hover:bg-foreground/[0.02]"
                  }`}
                >
                  <span className={`absolute right-3 top-3 flex h-4 w-4 items-center justify-center rounded-full border ${active ? "border-violet bg-violet" : "border-foreground/25"}`} aria-hidden="true">
                    {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </span>
                  <span className="block text-[13px] font-medium text-foreground">{t.label}</span>
                  <span className="mt-1 block text-xl font-semibold tracking-tight text-foreground">{t.price}<span className="text-xs font-normal text-muted-foreground">/mo</span></span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{t.members}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Need unlimited members? <Link href="/contact" className="text-violet underline-offset-4 hover:underline">Contact sales</Link> for Enterprise.
          </p>
        </fieldset>
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
        <p className="text-[12px] text-muted-foreground">Confirm your details before continuing to secure checkout.</p>
        <div className="flex items-center gap-2">
          <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button type="submit" loading={loading}>Create gym and continue</Button>
        </div>
      </div>
    </form>
  );
}
