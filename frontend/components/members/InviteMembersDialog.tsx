"use client";

import { useState } from "react";
import { useRef } from "react";
import { FileUp, X } from "lucide-react";
import { StepDialog } from "@/components/StepDialog";
import { api, ApiError } from "@/lib/api";

export type InviteResult = { member_id: string; email: string; invite_code: string; member_status: string; email_delivered: boolean };

const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;
const initials = (email: string) => email.split("@")[0].slice(0, 2).toUpperCase();

/** Invite one or many members: add addresses, review, send. */
export function InviteMembersDialog({
  open,
  onClose,
  gymName,
  onSent,
}: {
  open: boolean;
  onClose: () => void;
  gymName: string;
  onSent: (results: InviteResult[], failed: { email: string; error: string }[]) => void;
}) {
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState("");
  const [emails, setEmails] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  function reset() {
    setStep(1); setDraft(""); setEmails([]); setError(""); setSending(false);
  }
  function close() { reset(); onClose(); }

  const fileRef = useRef<HTMLInputElement>(null);

  /** Reads a CSV or text file and adds every email address in it. */
  async function importFile(file: File) {
    const text = await file.text();
    const found = text.match(/[^\s@,;"'<>]+@[^\s@,;"'<>]+\.[^\s@,;"'<>]+/g) ?? [];
    if (!found.length) { setError(`No email addresses found in ${file.name}`); return; }
    const fresh = [...new Set(found.map((f) => f.toLowerCase()))];
    setEmails((cur) => [...cur, ...fresh.filter((g) => !cur.includes(g))]);
    setError("");
  }

  function add(text: string) {
    const parts = text.split(/[\s,;]+/).map((p) => p.trim().toLowerCase()).filter(Boolean);
    const bad = parts.filter((p) => !EMAIL.test(p));
    const good = parts.filter((p) => EMAIL.test(p));
    setEmails((cur) => [...cur, ...good.filter((g) => !cur.includes(g))]);
    setError(bad.length ? `${bad.length === 1 ? `“${bad[0]}” isn't` : `${bad.length} entries aren't`} a valid email` : "");
    setDraft(bad.join(", "));
  }

  async function send() {
    setSending(true);
    const ok: InviteResult[] = [];
    const failed: { email: string; error: string }[] = [];
    for (const email of emails) {
      try { ok.push(await api.post<InviteResult>("/members/invite", { email })); }
      catch (e) { failed.push({ email, error: (e as ApiError).message }); }
    }
    onSent(ok, failed);
    close();
  }

  const orbit = emails.slice(0, 6);

  return (
    <StepDialog
      open={open}
      onClose={close}
      step={step}
      total={2}
      onBack={() => setStep(1)}
      title={step === 1 ? "Invite members" : "Ready to send"}
      description={step === 1
        ? "Add emails one by one or paste a list. Each person gets a single-use invite tied to their email."
        : `${emails.length} ${emails.length === 1 ? "invite" : "invites"} to ${gymName}. Members without email delivery get a code you can share.`}
      primary={step === 1 ? (emails.length ? "Continue" : "Add at least one email") : `Send ${emails.length} ${emails.length === 1 ? "invite" : "invites"}`}
      primaryDisabled={emails.length === 0}
      primaryLoading={sending}
      onPrimary={() => {
        if (step === 1) { if (draft.trim()) add(draft); setStep(2); }
        else void send();
      }}
      preview={
        <div className="step-orbit">
          <span className="step-orbit-ring" />
          <span className="step-orbit-ring step-orbit-ring-outer" />
          <span className="step-orbit-core">{gymName.slice(0, 1).toUpperCase()}</span>
          {Array.from({ length: 6 }, (_, i) => {
            const email = orbit[i];
            const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
            return (
              <span
                key={i}
                className={`step-orbit-dot ${email ? "is-filled" : ""}`}
                style={{ transform: `translate(${Math.cos(angle) * 140}px, ${Math.sin(angle) * 140}px)` }}
              >
                {email ? initials(email) : ""}
              </span>
            );
          })}
          {emails.length > 0 && <span className="step-orbit-count">{emails.length} added</span>}
        </div>
      }
    >
      {step === 1 ? (
        <div>
          <label htmlFor="invite-emails" className="mb-1.5 block text-[13px] text-muted-foreground">Email addresses</label>
          <input
            id="invite-emails"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              // Enter adds everything typed so far: one address, or a list
              // separated by commas, spaces or new lines.
              if (e.key === "Enter") { e.preventDefault(); if (draft.trim()) add(draft); }
            }}
            placeholder="ana@email.com, ben@email.com"
            className="h-10 w-full rounded-lg border border-foreground/15 bg-transparent px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground/40 focus:outline-none"
          />
          <p className={`mt-1.5 text-xs ${error ? "text-danger" : "text-muted-foreground"}`}>{error || "Type one or more addresses, separated by commas, then press Enter."}</p>
          <div className="mt-3 flex items-center gap-2">
            <input ref={fileRef} type="file" accept=".csv,.txt,text/csv,text/plain" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFile(f); e.target.value = ""; }} />
            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-foreground/15 px-3 text-[13px] text-foreground transition-colors hover:bg-foreground/[0.05]">
              <FileUp className="size-4" aria-hidden="true" />Import from file
            </button>
            <span className="text-xs text-muted-foreground">CSV or text, any column with emails</span>
          </div>
          {emails.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-foreground/15 px-4 py-8 text-center">
              <p className="text-sm text-foreground">No one added yet</p>
              <p className="mt-1 text-xs text-muted-foreground">People you add show up here, and around {gymName} on the left.</p>
            </div>
          ) : (
            <ul className="mt-6 flex flex-wrap gap-2">
              {emails.map((email) => (
                <li key={email} className="step-chip">
                  <span className="step-chip-avatar">{initials(email)}</span>
                  {email}
                  <button type="button" aria-label={`Remove ${email}`} onClick={() => setEmails((c) => c.filter((x) => x !== email))}><X className="h-3 w-3" aria-hidden="true" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)]">
          {emails.map((email) => (
            <li key={email} className="flex items-center gap-3 px-4 py-3">
              <span className="step-chip-avatar size-8 text-[11px]">{initials(email)}</span>
              <span className="min-w-0 flex-1 truncate text-sm text-foreground">{email}</span>
              <span className="text-xs text-muted-foreground">Member</span>
              <button type="button" aria-label={`Remove ${email}`} onClick={() => setEmails((c) => c.filter((x) => x !== email))} className="text-muted-foreground hover:text-foreground"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}
    </StepDialog>
  );
}
