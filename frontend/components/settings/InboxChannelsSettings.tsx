"use client";

/* Inbox channel settings. The inbox is in beta and not published yet, so these
   sections are not mounted anywhere; Settings › Beta tools lists them as
   disabled. Mount them from SettingsView again when the inbox ships. */

import { useCallback, useEffect, useState } from "react";
import { Alert, Badge, Button } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

interface InboxConnection {
  channel: string;
  connected: boolean;
  connected_at: string | null;
  webhook_url: string | null;
  voice_webhook_url: string | null;
  account_name?: string | null;
}

const INBOX_PROVIDERS = [
  { id: "email", title: "Email", detail: "Send and receive email with SMTP or Resend.", fields: [
    ["host", "SMTP host (optional with Resend)", "text"], ["port", "Port", "number"], ["username", "SMTP username", "text"], ["password", "SMTP password", "password"], ["from_email", "Sender email", "email"], ["resend_api_key", "Resend API key (optional)", "password"], ["inbound_webhook_secret", "Resend inbound webhook secret (optional)", "password"],
  ] },
  { id: "sms", title: "SMS · Twilio", detail: "Send and receive text messages with Twilio.", fields: [
    ["account_sid", "Account SID", "text"], ["auth_token", "Auth Token", "password"], ["from_number", "Twilio phone number", "text"], ["forward_to_number", "Gym call-forward number (optional, international format)", "tel"],
  ] },
  { id: "whatsapp", title: "WhatsApp · Twilio", detail: "Message members using your Twilio sender.", fields: [
    ["account_sid", "Account SID", "text"], ["auth_token", "Auth Token", "password"], ["from_number", "WhatsApp sender", "text"],
  ] },
  { id: "telegram", title: "Telegram", detail: "Create a bot with @BotFather, then paste its token. Acron checks the token and registers its own signed webhook, so there is no URL to copy.", fields: [
    ["bot_token", "Bot token from @BotFather", "password"],
  ] },
  { id: "line", title: "LINE", detail: "Connect your LINE Official Account.", fields: [
    ["access_token", "Channel access token", "password"], ["channel_secret", "Channel secret", "password"],
  ] },
  { id: "instagram", title: "Instagram Messaging", detail: "Uses the Instagram API with Instagram Login. Paste a long-lived Instagram access token with instagram_business_manage_messages; Acron detects the account and subscribes it to message webhooks. Pick any verify token and enter the same value in Meta.", fields: [
    ["access_token", "Instagram access token (long-lived)", "password"], ["app_secret", "Instagram app secret", "password"], ["verify_token", "Webhook verify token (you choose)", "password"],
    ["sender_id", "Instagram account ID (optional, detected)", "text"],
  ] },
  { id: "messenger", title: "Facebook Messenger and lead ads", detail: "Paste your Facebook Page ID and a Page access token with pages_messaging and pages_manage_metadata. Acron verifies the Page and subscribes it to messages (and lead forms, if listed). Pick any verify token and enter the same value in Meta.", fields: [
    ["sender_id", "Facebook Page ID", "text"], ["page_access_token", "Page access token", "password"], ["app_secret", "Meta app secret", "password"], ["verify_token", "Webhook verify token (you choose)", "password"],
    ["lead_form_ids", "Lead form IDs (optional, comma-separated)", "text"],
  ] },
  { id: "wechat", title: "WeChat Official Account", detail: "Connect your WeChat Official Account.", fields: [
    ["app_id", "App ID", "text"], ["app_secret", "App secret", "password"], ["verify_token", "Webhook token", "password"],
  ] },
  { id: "web_chat", title: "Member web chat", detail: "Share a chat link with members and prospects.", fields: [],
  },
] as const;

export function InboxWebhooks({ onOpenChannels }: { onOpenChannels: () => void }) {
  const [connections, setConnections] = useState<InboxConnection[] | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    let active = true;
    api.get<InboxConnection[]>("/inbox/channels")
      .then((items) => { if (active) setConnections(items); })
      .catch((e) => { if (active) setError((e as ApiError).message || "Could not load webhooks."); });
    return () => { active = false; };
  }, []);

  const urls = (connections ?? []).flatMap((connection) => {
    if (!connection.connected) return [];
    const title = INBOX_PROVIDERS.find((provider) => provider.id === connection.channel)?.title ?? connection.channel;
    return [
      ...(connection.webhook_url && connection.channel !== "telegram" && connection.channel !== "web_chat" ? [{ title, url: connection.webhook_url }] : []),
      ...(connection.channel === "sms" && connection.voice_webhook_url ? [{ title: "Twilio Voice", url: connection.voice_webhook_url }] : []),
    ];
  });

  async function copy(url: string) {
    try { await navigator.clipboard.writeText(url); setCopied(url); setError(""); }
    catch { setError("Could not copy the URL. Select and copy it manually."); }
  }

  return <div className="space-y-4 py-4">
    {error && <Alert>{error}</Alert>}
    {!connections && !error && <p role="status" className="text-sm text-muted-foreground">Loading webhooks…</p>}
    {connections && urls.length === 0 && <p className="text-sm text-muted-foreground">No webhook URLs yet. Connect a channel to get started.</p>}
    {urls.map(({ title, url }) => <div key={title} className="space-y-2 border-b border-border pb-4">
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="break-all font-mono text-xs text-muted-foreground">{url}</p>
      <Button variant="secondary" onClick={() => void copy(url)}>{copied === url ? "Copied" : "Copy URL"}</Button>
    </div>)}
    <p className="text-xs leading-5 text-muted-foreground">Add each URL in your provider settings. Telegram registers its webhook automatically. A public HTTPS API URL is required.</p>
    <Button variant="secondary" onClick={onOpenChannels}>Manage channels</Button>
  </div>;
}

export function InboxChannelsSection() {
  const [connections, setConnections] = useState<InboxConnection[]>([]);
  const [showMore, setShowMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    setError("");
    try {
      setConnections(await api.get<InboxConnection[]>("/inbox/channels"));
    } catch (e) {
      setError((e as ApiError).message || "Could not load inbox connections.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { queueMicrotask(() => void refresh()); }, [refresh]);

  const startEdit = (id: string) => {
    setError(""); setNotice(""); setValues({}); setEditing(id);
  };

  const submit = async (id: string) => {
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await api.put<InboxConnection>(`/inbox/channels/${id}`, { credentials: id === "web_chat" ? { enabled: true } : values });
      setConnections((items) => items.map((item) => item.channel === id ? result : item));
      setEditing(null); setValues({});
      setNotice(`${INBOX_PROVIDERS.find((provider) => provider.id === id)?.title ?? id} ${id === "web_chat" ? "enabled" : "connected and verified"}.`);
      await refresh();
    } catch (e) {
      setError((e as ApiError).message || "Could not connect this provider.");
    } finally { setBusy(false); }
  };

  const disconnect = async (id: string) => {
    const providerName = INBOX_PROVIDERS.find((provider) => provider.id === id)?.title ?? id;
    const webhookNote = ["sms", "whatsapp", "line", "instagram", "messenger", "wechat", "email"].includes(id)
      ? " Remove its webhook URL from the provider console first to stop inbound retries."
      : "";
    if (!window.confirm(`Disconnect ${providerName}? Outbound messages will stop.${webhookNote}`)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await api.del(`/inbox/channels/${id}`);
      setConnections((items) => items.map((item) => item.channel === id ? { ...item, connected: false, connected_at: null, webhook_url: null } : item));
      setNotice(`${INBOX_PROVIDERS.find((provider) => provider.id === id)?.title ?? id} disconnected.`);
    } catch (e) { setError((e as ApiError).message || "Could not disconnect this provider."); }
    finally { setBusy(false); }
  };

  const copyWebhook = async (url: string) => {
    try { await navigator.clipboard.writeText(url); setNotice("Webhook URL copied."); }
    catch { setError("Could not copy the webhook URL. Select and copy it manually."); }
  };

  const connectionFor = (id: string) => connections.find((item) => item.channel === id);
  if (loading) return <p className="py-4 text-sm text-muted-foreground">Loading connected providers…</p>;

  return <div className="py-4">
    {error && <div className="mb-4"><Alert>{error}</Alert></div>}
    {notice && <div className="mb-4" role="status"><Alert tone="success">{notice}</Alert></div>}
    <div className="overflow-hidden rounded-lg border border-[var(--border)] divide-y divide-[var(--border)]">
    {INBOX_PROVIDERS.filter((provider, index) => showMore || index < 4 || connectionFor(provider.id)?.connected).map((provider) => {
      const connection = connectionFor(provider.id);
      const isEditing = editing === provider.id;
      return <div key={provider.id} className="px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-medium text-foreground">{provider.title}</h3>
              <Badge tone={connection?.connected ? "success" : "neutral"}>{connection?.connected ? "Connected" : "Not connected"}</Badge>
            </div>
            {connection?.connected && connection.account_name && <p className="mt-1 text-xs text-muted-foreground">Connected as {connection.account_name}</p>}
            {isEditing && <p className="mt-1 text-xs leading-5 text-muted-foreground">{provider.detail}</p>}
          </div>
          {!isEditing && <div className="flex shrink-0 gap-2">
            <Button variant="secondary" disabled={busy} onClick={() => startEdit(provider.id)}>{connection?.connected ? "Update" : "Connect"}</Button>
            {connection?.connected && <Button variant="danger" disabled={busy} onClick={() => void disconnect(provider.id)}>Disconnect</Button>}
          </div>}
        </div>
        {connection?.connected && connection.webhook_url && provider.id !== "telegram" && <div className="mt-4 rounded-md bg-foreground/[0.035] p-3">
          <p className="text-xs font-medium text-foreground">{provider.id === "web_chat" ? "Member chat link" : "Provider webhook URL"}</p>
          <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">{connection.webhook_url}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2"><Button variant="secondary" onClick={() => void copyWebhook(connection.webhook_url!)}>Copy {provider.id === "web_chat" ? "link" : "URL"}</Button>{provider.id !== "web_chat" && <span className="text-[11px] text-muted-foreground">Add this URL in your provider settings. Keep it private.</span>}</div>
        </div>}
        {connection?.connected && provider.id === "sms" && connection.voice_webhook_url && <div className="mt-3 rounded-md bg-foreground/[0.035] p-3">
          <p className="text-xs font-medium text-foreground">Twilio Voice webhook URL</p><p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">{connection.voice_webhook_url}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2"><Button variant="secondary" onClick={() => void copyWebhook(connection.voice_webhook_url!)}>Copy URL</Button><span className="text-[11px] text-muted-foreground">Set this as your Twilio number’s incoming voice URL.</span></div>
        </div>}
        {isEditing && <div className="mt-4 border-t border-[var(--border)] pt-4">
          {connection?.connected && <p className="mb-3 text-xs text-muted-foreground">Enter your credentials again to update this connection. Saved secrets are not shown.</p>}
          {provider.id === "messenger" && <p className="mb-3 text-xs text-muted-foreground">For lead ads, list the form IDs below and grant lead-retrieval access. Lead intake does not grant marketing consent.</p>}
          {(provider.id === "instagram" || provider.id === "messenger") && <p className="mb-3 text-xs text-muted-foreground">Meta only lets you reply within 24 hours of a person&apos;s last message.</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {provider.fields.map(([key, label, type]) => <label key={key} className="block text-xs text-muted-foreground">{label}
              <input type={type} inputMode={type === "number" ? "numeric" : undefined} autoComplete="off" value={values[key] ?? ""} onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))} className="mt-1.5 h-9 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-foreground outline-none focus:border-brand" />
            </label>)}
            {provider.id === "email" && <label className="flex items-center gap-2 self-end pb-2 text-xs text-muted-foreground"><input type="checkbox" checked={values.use_tls !== "false"} onChange={(event) => setValues((current) => ({ ...current, use_tls: String(event.target.checked) }))} />Use STARTTLS</label>}
          </div>
          <div className="mt-4 flex justify-end gap-2"><Button variant="secondary" disabled={busy} onClick={() => { setEditing(null); setValues({}); }}>Cancel</Button><Button disabled={busy} loading={busy} onClick={() => void submit(provider.id)}>{connection?.connected ? "Save connection" : provider.id === "web_chat" ? "Enable chat" : "Verify and connect"}</Button></div>
        </div>}
      </div>;
    })}
    </div>
    <button type="button" onClick={() => setShowMore((value) => !value)} aria-expanded={showMore} className="mt-3 rounded-md px-1 py-1 text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
      {showMore ? "Show fewer channels" : "Show more channels"}
    </button>
  </div>;
}
