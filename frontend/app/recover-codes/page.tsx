"use client";

import { useState, useRef, useEffect } from "react";
import Link from "@/components/SiteLink";
import { AuthShell } from "@/components/AuthShell";
import { Alert, Button, Input } from "@/components/ui";
import { userMessage, safeDetail } from "@/lib/errors";

export default function RecoverCodesPage() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    emailRef.current?.focus();
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim()) { setError("Enter your email."); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/recover-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(safeDetail(data, "Request failed"));
      setDone(true);
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title={done ? "Check your inbox" : "Find your gym code"}
      description={done
        ? `If an account exists for ${email}, we’ve emailed your gym codes.`
        : "Enter your email to receive the codes for the gyms you belong to."}
      footer={<Link href="/login" className="auth-link">Back to sign in</Link>}
    >
      <div className="auth-form-card">
        {error && (
          <div className="mb-5">
            <Alert onDismiss={() => setError("")}>{error}</Alert>
          </div>
        )}

        {!done && (
          <form onSubmit={onSubmit} className="space-y-5">
            <Input
              ref={emailRef}
              label="Email address"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />

            <Button type="submit" loading={loading} className="w-full">
              Send my codes
            </Button>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
