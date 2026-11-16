"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { Alert, Button, Input } from "@/components/ui";

/**
 * Member entry point: type the gym's code (from a flyer, the front desk or a
 * friend) and continue to that gym's signup. Same flow as a shared
 * /join/<CODE> link, for people who only have the code.
 */
export default function JoinWithCodePage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (clean.length < 4) {
      setError("Enter your gym's code, for example IRON-PULS-3K9.");
      return;
    }
    router.push(`/join/${encodeURIComponent(clean)}`);
  }

  return (
    <AuthShell
      eyebrow="MEMBERS"
      title="Join your gym"
      description="Enter the gym code your gym gave you. Already a member somewhere else? Use the same email and password."
      footer={
        <div className="space-y-1 text-center text-sm">
          <p>Already joined? <Link href="/login" className="auth-link">Sign in</Link></p>
          <p className="text-xs text-[var(--muted)]">
            Got an invite email instead? <Link href="/redeem/member" className="auth-link">Member invite</Link> · <Link href="/redeem" className="auth-link">Staff invite</Link>
          </p>
        </div>
      }
    >
      <div className="auth-form-card">
        {error && <div className="mb-5"><Alert onDismiss={() => setError("")}>{error}</Alert></div>}
        <form onSubmit={onSubmit} className="space-y-5">
          <Input
            label="Gym code"
            labelVariant="sentence"
            value={code}
            onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(""); }}
            placeholder="IRON-PULS-3K9"
            autoComplete="off"
            autoFocus
            required
          />
          <Button type="submit" className="w-full">Continue</Button>
        </form>
      </div>
    </AuthShell>
  );
}
