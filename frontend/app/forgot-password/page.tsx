"use client";

import { useState, useRef, useEffect } from "react";
import Link from "@/components/SiteLink";
import { AuthShell } from "@/components/AuthShell";
import { Alert, Button, Input } from "@/components/ui";
import { userMessage, safeDetail } from "@/lib/errors";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    emailRef.current?.focus();
    // The emailed button carries the details after "#", which never reaches a server.
    const link = new URLSearchParams(window.location.hash.slice(1));
    const linkEmail = link.get("email");
    const linkToken = link.get("token");
    if (!linkEmail || !linkToken) return;
    window.history.replaceState(null, "", window.location.pathname);
    queueMicrotask(() => { setEmail(linkEmail); setToken(linkToken); setStep("reset"); });
  }, []);

  async function sendReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim()) { setError("Enter your email."); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/password-reset/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(safeDetail(data, "Request failed"));
      setStep("reset");
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function confirmReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!token.trim()) { setError("Enter the reset token from your email."); return; }
    if (newPassword.length < 12) { setError("Password must be at least 12 characters."); return; }
    if (newPassword !== confirmPassword) { setError("Passwords do not match."); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/password-reset/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token: token.trim(), new_password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(safeDetail(data, "Reset failed"));
      setDone(true);
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <AuthShell
        title="Password updated"
        description="Sign in with your new password."
        footer={<Link href="/login" className="auth-link">Back to sign in</Link>}
      />
    );
  }

  return (
    <AuthShell
      eyebrow="Password reset"
      title={step === "request" ? "Reset your password" : "Check your email"}
      description={step === "request" ? "Enter your email and we'll send you a reset token." : `A reset token was sent to ${email}. Enter it below with your new password.`}
      footer={<>Back to <Link href="/login" className="auth-link">sign in</Link></>}
    >
      <div className="auth-form-card">
        {error && (
          <div className="mb-5">
            <Alert onDismiss={() => setError("")}>{error}</Alert>
          </div>
        )}

        {step === "request" ? (
          <form onSubmit={sendReset} className="space-y-5">
            <Input
              ref={emailRef}
              label="Work email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@yourcompany.com"
            />
            <Button type="submit" loading={loading} className="w-full">
              Send reset token
            </Button>
          </form>
        ) : (
          <form onSubmit={confirmReset} className="space-y-5">
            <div className="rounded-xl bg-info-bg px-4 py-3.5 text-sm leading-relaxed text-info">
              A reset token was sent to {email}. It expires after a short time and works once.
            </div>

            <Input
              label="Reset token"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste the token from your email"
            />

            <Input
              label="New password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="12+ chars, mixed case, number, symbol"
              trailing={
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              }
            />

            <Input
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat your new password"
            />

            <Button type="submit" loading={loading} className="w-full">
              Reset password
            </Button>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
