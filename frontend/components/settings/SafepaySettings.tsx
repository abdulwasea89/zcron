"use client";

/* The gym's own Safepay account (owner only). Secrets are write-only: they are
   sent once, stored encrypted by the API and never returned to the browser. */

import { useEffect, useState } from "react";
import { Alert, Badge, Button, Input, Select, Spinner } from "@/components/ui";
import { Row } from "@/components/settings/primitives";
import { api } from "@/lib/api";
import { userMessage } from "@/lib/errors";

interface SafepayAccount {
  connected: boolean;
  enabled?: boolean;
  environment?: "sandbox" | "production";
  public_key?: string;
  webhook_url?: string;
  webhook_secret_saved?: boolean;
}

const PATH = "/payments/providers/safepay";

export function SafepaySettings() {
  const [account, setAccount] = useState<SafepayAccount | null>(null);
  const [editing, setEditing] = useState(false);
  const [environment, setEnvironment] = useState("sandbox");
  const [publicKey, setPublicKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function apply(next: SafepayAccount) {
    setAccount(next);
    setEnvironment(next.environment ?? "sandbox");
    setPublicKey(next.public_key ?? "");
    setSecretKey("");
    setWebhookSecret("");
    setEditing(!next.connected);
  }

  useEffect(() => {
    let active = true;
    api.get<SafepayAccount>(PATH)
      .then((next) => { if (active) apply(next); })
      .catch((e) => { if (active) setError(userMessage(e, "Could not load the Safepay settings.")); });
    return () => { active = false; };
  }, []);

  async function run(action: () => Promise<SafepayAccount>, done: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      apply(await action());
      setNotice(done);
    } catch (e) {
      setError(userMessage(e, "Could not save the Safepay settings."));
    } finally {
      setBusy(false);
    }
  }

  const connected = Boolean(account?.connected);
  const needsSecret = !connected || environment !== account?.environment;
  const canSave = publicKey.trim().length >= 8 && (!needsSecret || secretKey.trim().length >= 8);

  const save = () => run(
    () => api.put<SafepayAccount>(PATH, {
      environment,
      public_key: publicKey.trim(),
      ...(secretKey.trim() ? { secret_key: secretKey.trim() } : {}),
      ...(webhookSecret.trim() ? { webhook_secret: webhookSecret.trim() } : {}),
    }),
    "Safepay settings saved.",
  );

  async function copyWebhook() {
    try {
      await navigator.clipboard.writeText(account?.webhook_url ?? "");
      setNotice("Webhook URL copied.");
    } catch {
      setError("Could not copy. Select the URL and copy it manually.");
    }
  }

  return (
    <>
      <Row label="Safepay" description="Pakistan: members pay into your own Safepay account">
        <div className="flex items-center gap-2 sm:justify-end">
          {!account && !error && <Spinner />}
          {account && (
            <Badge tone={!connected ? "neutral" : account.enabled ? "success" : "warning"}>
              {!connected ? "Not connected" : account.enabled ? `Connected · ${account.environment}` : "Turned off"}
            </Badge>
          )}
          {connected && !editing && <Button variant="secondary" onClick={() => setEditing(true)}>Edit keys</Button>}
        </div>
      </Row>

      {(error || notice) && (
        <div className="px-4 py-3">
          {error ? <Alert inline onDismiss={() => setError("")}>{error}</Alert> : <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
        </div>
      )}

      {account && editing && (
        <>
          <Row label="Environment" description="Sandbox uses test money">
            <Select size="sm" value={environment} onChange={(e) => setEnvironment(e.target.value)}>
              <option value="sandbox">Sandbox (testing)</option>
              <option value="production">Production (real payments)</option>
            </Select>
          </Row>
          <Row label="Public key" description="Safepay › Developers › API">
            <Input aria-label="Safepay public key" value={publicKey} autoComplete="off" spellCheck={false}
              onChange={(e) => setPublicKey(e.target.value)} placeholder="sec_…" />
          </Row>
          <Row label="Secret key" description={needsSecret ? "The private key from the same page" : "Leave blank to keep the saved key"}>
            <Input aria-label="Safepay secret key" type="password" value={secretKey} autoComplete="new-password"
              onChange={(e) => setSecretKey(e.target.value)} placeholder={needsSecret ? "Private key" : "Saved"} />
          </Row>
          <Row label="Webhook secret" description={connected ? "Safepay › Developers › Endpoints › View shared secret" : "Add this after saving the keys"}>
            <Input aria-label="Safepay webhook secret" type="password" value={webhookSecret} autoComplete="new-password"
              onChange={(e) => setWebhookSecret(e.target.value)} placeholder={account.webhook_secret_saved ? "Saved" : "Not added yet"} />
          </Row>
          <div className="flex justify-end gap-2 px-4 py-3">
            {connected && <Button variant="secondary" disabled={busy} onClick={() => apply(account)}>Cancel</Button>}
            <Button disabled={busy || !canSave} onClick={() => void save()}>
              {busy ? "Checking with Safepay…" : connected ? "Save Safepay keys" : "Connect Safepay"}
            </Button>
          </div>
        </>
      )}

      {account?.webhook_url && (
        <Row label="Webhook URL" description={account.webhook_secret_saved ? "Registered in Safepay › Developers › Endpoints" : "Next: add this URL in Safepay, then save its shared secret above"}>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <code className="max-w-full break-all text-xs text-muted-foreground">{account.webhook_url}</code>
            <Button variant="secondary" onClick={() => void copyWebhook()}>Copy URL</Button>
          </div>
        </Row>
      )}

      {connected && account?.enabled && (
        <Row label="Turn off Safepay" description="Members stop seeing it. Earlier payments can still be refunded.">
          <div className="sm:text-right">
            <Button variant="secondary" disabled={busy}
              onClick={() => void run(() => api.del<SafepayAccount>(PATH), "Safepay turned off.")}>Turn off</Button>
          </div>
        </Row>
      )}
    </>
  );
}
