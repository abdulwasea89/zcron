import React, { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AppScreen } from "@/components/app-screen";
import { Text } from "@/components/ui/text";
import { Button } from "@/components/ui/button";
import { usePalette } from "@/hooks/use-palette";
import { api, ApiError } from "@/lib/api";
import { elevation, fonts } from "@/lib/theme";

const AUDIENCES = [
  { key: "active", label: "Active members" },
  { key: "grace", label: "Payment due" },
  { key: "expired", label: "Expired" },
  { key: "", label: "Everyone" },
] as const;

const TEMPLATES = [
  { title: "Gym closed", body: "We’re closed on Sunday for maintenance. See you Monday!" },
  { title: "Holiday hours", body: "Holiday hours this week: 8 AM – 2 PM. Normal hours resume next week." },
  { title: "New class", body: "New class on the schedule — open the app to book your spot." },
];

interface SendResult { targeted: number; sent: number; suppressed: number; failed: number }

/**
 * Quick text announcement to members, delivered in-app (spec §9 mobile quick
 * actions). It's sent as an in-app campaign, so it reaches members who have
 * allowed in-app messages; the result says exactly how many it reached.
 */
export default function AnnounceScreen() {
  const p = usePalette();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<(typeof AUDIENCES)[number]["key"]>("active");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SendResult | null>(null);

  const ready = title.trim().length > 0 && body.trim().length > 0;

  const send = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const campaign = await api.post<{ id: string }>("/campaigns", {
        title: title.trim(),
        subject: title.trim(),
        body: body.trim(),
        channel: "in_app",
        member_status: audience || null,
      }, { idempotent: true });
      const r = await api.post<SendResult>(`/campaigns/${campaign.id}/send`, {}, { idempotent: true });
      setResult(r);
      setTitle("");
      setBody("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't send the announcement. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const input = { fontFamily: fonts.regular, fontSize: 15, borderWidth: 1, borderColor: p.border, backgroundColor: p.surface } as const;

  return (
    <AppScreen title="Announcement" subtitle="A short message to your members" showBackButton showNotifications={false}>
      {result ? (
        <View className="mb-5 flex-row items-start gap-3 rounded-2xl bg-surface p-4" style={elevation.card}>
          <Ionicons name={result.sent > 0 ? "checkmark-circle" : "information-circle"} size={20} color={result.sent > 0 ? p.success : p.warning} />
          <View className="flex-1">
            <Text type="body-sm" weight="semibold" className="text-foreground">
              {result.sent > 0 ? `Sent to ${result.sent} member${result.sent === 1 ? "" : "s"}` : "No one received it"}
            </Text>
            <Text type="body-xs" className="mt-0.5 text-muted">
              {result.sent > 0
                ? "They’ll see it in their notifications."
                : "No members in that group have allowed in-app messages yet."}
              {result.failed ? ` ${result.failed} failed.` : ""}
            </Text>
          </View>
        </View>
      ) : null}

      <Text type="body-sm" weight="semibold" className="mb-2 text-foreground">Start from</Text>
      <View className="mb-5 flex-row flex-wrap gap-2">
        {TEMPLATES.map((t) => (
          <Pressable key={t.title} onPress={() => { setTitle(t.title); setBody(t.body); setResult(null); }} accessibilityRole="button" className="rounded-full bg-surface px-3 py-2 active:opacity-70" style={{ borderWidth: 1, borderColor: p.border }}>
            <Text type="body-xs" weight="medium" className="text-foreground">{t.title}</Text>
          </Pressable>
        ))}
      </View>

      <Text type="body-sm" weight="semibold" className="mb-1.5 text-foreground">Title</Text>
      <TextInput value={title} onChangeText={setTitle} placeholder="e.g. Gym closed Sunday" placeholderTextColor={p.placeholder} maxLength={120} accessibilityLabel="Title" maxFontSizeMultiplier={1.25} className="mb-4 min-h-[46px] rounded-xl px-4 text-foreground" style={input} />

      <Text type="body-sm" weight="semibold" className="mb-1.5 text-foreground">Message</Text>
      <TextInput value={body} onChangeText={setBody} placeholder="What do members need to know?" placeholderTextColor={p.placeholder} multiline maxLength={2000} accessibilityLabel="Message" maxFontSizeMultiplier={1.25} className="mb-1 min-h-[110px] rounded-xl px-4 py-3 text-foreground" style={[input, { textAlignVertical: "top" }]} />
      <Text type="body-xs" className="mb-4 text-right text-muted">{body.length}/2000</Text>

      <Text type="body-sm" weight="semibold" className="mb-2 text-foreground">Send to</Text>
      <View className="mb-6 flex-row flex-wrap gap-2">
        {AUDIENCES.map((a) => {
          const on = audience === a.key;
          return (
            <Pressable key={a.label} onPress={() => setAudience(a.key)} accessibilityRole="radio" accessibilityState={{ selected: on }} className="min-h-[34px] justify-center rounded-full px-3.5" style={{ backgroundColor: on ? p.ink : p.surface, borderWidth: on ? 0 : 1, borderColor: p.border }}>
              <Text type="body-xs" weight="semibold" style={{ color: on ? p.inkForeground : p.foreground }}>{a.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {error ? <Text type="body-sm" accessibilityLiveRegion="polite" className="mb-3 text-danger">{error}</Text> : null}
      <Button loading={busy} disabled={!ready} onPress={send}>Send announcement</Button>
    </AppScreen>
  );
}
