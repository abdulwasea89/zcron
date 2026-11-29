"use client";

import { Suspense, useState, useEffect, useRef } from "react";
import Link from "@/components/SiteLink";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Building2, Mail, UserPlus, Users } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { Alert, Button, Input } from "@/components/ui";
import { loginSchema } from "@/lib/validation/auth";
import { collectErrors } from "@/lib/validation/shared";
import { userMessage, safeDetail } from "@/lib/errors";

const accountOptions = [
  { href: "/join", title: "Join a gym", detail: "I have my gym’s code", Icon: Users },
  { href: "/redeem", title: "Accept a staff invite", detail: "I received an invite from my gym", Icon: UserPlus },
  { href: "/register", title: "Register a gym", detail: "I want to set up a gym workspace", Icon: Building2 },
];

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/app";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [orgCode, setOrgCode] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [needsMfa, setNeedsMfa] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const emailRef = useRef<HTMLInputElement>(null);
  const mfaRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (needsMfa) mfaRef.current?.focus();
  }, [needsMfa]);

  function validate(): boolean {
    const { success, errors } = collectErrors(loginSchema, { email, password, orgCode });
    setFieldErrors(errors);
    return success;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          org_code: orgCode || null,
          mfa_code: mfaCode || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(safeDetail(data, "Invalid credentials"));
      if (data.requires_mfa) {
        setNeedsMfa(true);
        setError("");
        return;
      }
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function backToSignIn() {
    setNeedsMfa(false);
    setPassword("");
    setShowPassword(false);
    setMfaCode("");
    setError("");
    requestAnimationFrame(() => emailRef.current?.focus());
  }

  return (
    <AuthShell
      title={needsMfa ? "Verify your identity" : "Sign in"}
      description={needsMfa
        ? <>Enter the 6-digit authenticator code for <strong className="font-medium text-foreground">{email.trim()}</strong>.</>
        : "Access your gym workspace or member account."}
      aside={needsMfa ? undefined : (
        <section aria-labelledby="new-to-gym" className="min-w-0 rounded-2xl border border-border bg-background p-4 sm:p-6">
          <h2 id="new-to-gym" className="mb-3 text-lg font-semibold tracking-tight text-foreground">New here?</h2>
          <div className="divide-y divide-border">
            {accountOptions.map(({ href, title, detail, Icon }) => (
              <Link key={href} href={href} className="group flex min-h-14 items-center gap-3 rounded-sm py-3 hover:bg-foreground/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface text-muted-foreground group-hover:text-foreground">
                  <Icon size={18} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-medium">{title}</span>
                  <span className="block text-sm leading-5 text-muted-foreground">{detail}</span>
                </span>
                <ArrowRight size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            ))}
          </div>
          <div className="mt-3 border-t border-border pt-3 text-sm leading-5 text-muted-foreground">
            <p>Got a member invite email?</p>
            <Link href="/redeem/member" className="inline-flex min-h-9 items-center font-medium text-brand underline-offset-4 hover:underline">Use your invite code</Link>
          </div>
        </section>
      )}
    >
      {error && (
        <div className="mb-5">
          <Alert onDismiss={() => setError("")}>{error}</Alert>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-5">
        {!needsMfa ? (
          <>
            <Input
              ref={emailRef}
              label="Email address"
              name="email"
              labelVariant="sentence"
              type="email"
              autoComplete="username"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => { setEmail(e.target.value); setFieldErrors((p) => ({ ...p, email: "" })); }}
              placeholder="you@example.com"
              error={fieldErrors.email}
              aria-invalid={Boolean(fieldErrors.email)}
            />

            <div>
              <Input
                label="Password"
                name="password"
                labelVariant="sentence"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => { setPassword(e.target.value); setFieldErrors((p) => ({ ...p, password: "" })); }}
                placeholder="Enter your password"
                error={fieldErrors.password}
                aria-invalid={Boolean(fieldErrors.password)}
                trailing={
                  <button
                    type="button"
                    className="min-h-10 rounded px-2 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                }
              />

              <Link href="/forgot-password" className="mt-2 block w-fit text-sm font-medium text-brand underline-offset-4 hover:underline">
                Forgot password?
              </Link>
            </div>

            <div>
              <Input
                label="Gym code"
                name="org_code"
                autoCapitalize="characters"
                spellCheck={false}
                aria-describedby="login-org-hint"
                labelVariant="sentence"
                value={orgCode}
                onChange={(e) => { setOrgCode(e.target.value.toUpperCase()); setFieldErrors((p) => ({ ...p, orgCode: "" })); }}
                placeholder="e.g. IRON-PULS-3K9"
                autoComplete="off"
                error={fieldErrors.orgCode}
                aria-invalid={Boolean(fieldErrors.orgCode)}
              />

              <p id="login-org-hint" className="mt-1.5 text-sm leading-5 text-muted-foreground">
                Members and staff enter their gym code. Owners can leave it blank.
              </p>
              <Link href="/recover-codes" className="mt-2 block w-fit text-sm font-medium text-brand underline-offset-4 hover:underline">
                Find your gym code
              </Link>
            </div>

            <Button type="submit" loading={loading} className="min-h-11 w-full text-base">
              Sign in
              <ArrowRight size={16} aria-hidden="true" />
            </Button>
          </>
        ) : (
          <>
            <Input
              ref={mfaRef}
              label="Authenticator code"
              name="mfa_code"
              pattern="[0-9]{6}"
              labelVariant="sentence"
              inputMode="numeric"
              maxLength={6}
              required
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))}
              placeholder="000000"
              autoComplete="one-time-code"
            />

            <Button type="submit" loading={loading} className="min-h-11 w-full text-base">
              Verify and sign in
            </Button>
            <Button type="button" variant="ghost" disabled={loading} onClick={backToSignIn} className="min-h-11 w-full">
              Use a different account
            </Button>
          </>
        )}
      </form>

      {!needsMfa && (
        <Link href="/magic-link" className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-md border border-border px-3 text-center text-sm font-medium transition-colors hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-brand">
          <Mail size={16} aria-hidden="true" />
          Email me a sign-in link
        </Link>
      )}
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div role="status" className="flex min-h-dvh items-center justify-center text-muted-foreground">
        Loading sign-in…
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
