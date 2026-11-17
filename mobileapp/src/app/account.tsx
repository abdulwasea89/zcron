import React, { useState } from "react";
import { Pressable, TextInput, View, useColorScheme } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AppScreen } from "@/components/app-screen";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { Text } from "@/components/ui/text";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTitle } from "@/components/ui/sheet";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { api, ApiError } from "@/lib/api";
import { nameSchema, phoneSchema } from "@/lib/validations";
import { elevation, fonts, getPastel, pastelFor } from "@/lib/theme";
import { useAuthStore } from "@/stores/auth-store";
import type { ProfileOut, ProfileUpdateRequest } from "@/types/api";

type IconName = React.ComponentProps<typeof Ionicons>["name"];
type Key = keyof ProfileUpdateRequest;

interface FieldDef {
  key: Key | "email";
  label: string;
  icon: IconName;
  editable: boolean;
  multiline?: boolean;
  keyboard?: "default" | "phone-pad";
  placeholder?: string;
  note?: string;
  memberOnly?: boolean;
}

const FIELDS: FieldDef[] = [
  { key: "full_name", label: "Name", icon: "person-circle-outline", editable: true, placeholder: "Your full name" },
  { key: "email", label: "Email address", icon: "mail-outline", editable: false, note: "Sign-in and receipts go to this address." },
  { key: "phone", label: "Mobile number", icon: "phone-portrait-outline", editable: true, keyboard: "phone-pad", placeholder: "+1 555 0100" },
  { key: "city", label: "City", icon: "location-outline", editable: true, placeholder: "Where you live" },
  { key: "occupation", label: "Occupation", icon: "briefcase-outline", editable: true, placeholder: "e.g. Designer" },
  { key: "emergency_contact", label: "Emergency contact", icon: "medkit-outline", editable: true, placeholder: "Name and phone" },
  { key: "goals", label: "Training goals", icon: "trophy-outline", editable: true, multiline: true, placeholder: "What you're working towards", memberOnly: true },
  { key: "health_notes", label: "Health notes", icon: "heart-outline", editable: true, multiline: true, placeholder: "Injuries or conditions your coach should know", note: "Only owners and managers can see this.", memberOnly: true },
];

function validate(key: Key, value: string): string | null {
  const v = value.trim();
  if (key === "full_name") {
    const r = nameSchema.safeParse(v);
    return r.success ? null : r.error.issues[0]?.message ?? "Enter your name";
  }
  if (key === "phone" && v) {
    const r = phoneSchema.safeParse(v);
    return r.success ? null : r.error.issues[0]?.message ?? "Enter a valid phone number";
  }
  return null;
}

/**
 * My profile: each detail as a row (icon, label, value) with an edit pencil.
 * Editing opens a one-field sheet, so changing a phone number is one tap and
 * one save — not a long form.
 */
export default function AccountScreen() {
  const p = usePalette();
  const isDark = useColorScheme() === "dark";
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const profile = useGet<ProfileOut>("/auth/me/profile", ["membership.changed"]);
  const [editing, setEditing] = useState<FieldDef | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMember = user?.role === "member";
  const data = profile.data;
  const name = data?.full_name ?? user?.full_name ?? "";
  const tone = getPastel(isDark, pastelFor(name || user?.email || "a"));
  const initials = name.trim() ? name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") : (user?.email ?? "?")[0]!.toUpperCase();

  const valueOf = (f: FieldDef) => (f.key === "email" ? data?.email : (data?.[f.key as keyof ProfileOut] as string | null | undefined)) ?? "";

  const open = (f: FieldDef) => {
    setEditing(f);
    setDraft(valueOf(f));
    setError(null);
  };

  const save = async () => {
    if (!editing || editing.key === "email") return;
    const key = editing.key as Key;
    const err = validate(key, draft);
    if (err) return setError(err);
    setBusy(true);
    setError(null);
    try {
      const value = draft.trim();
      await api.patch("/auth/me/profile", { [key]: key === "full_name" ? value : value || null }, { idempotent: true });
      if (key === "full_name" && user) setUser({ ...user, full_name: value });
      setEditing(null);
      profile.refetch();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't save. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen title="My profile" showBackButton showNotifications={false}>
      {profile.loading && !data ? (
        <DashboardSkeleton variant="list" />
      ) : profile.error || !data ? (
        <DashboardError message={profile.error ?? "Couldn't load your profile."} onRetry={profile.refetch} />
      ) : (
        <View>
          <View className="mb-6 items-center">
            <View className="h-24 w-24 items-center justify-center rounded-full" style={{ backgroundColor: tone.fill }}>
              <Text maxFontSizeMultiplier={1} style={{ fontFamily: fonts.bold, fontSize: 34, color: tone.ink }}>{initials}</Text>
            </View>
          </View>

          <View className="overflow-hidden rounded-2xl bg-surface" style={elevation.card}>
            {FIELDS.filter((f) => !f.memberOnly || isMember).map((f, i) => {
              const value = valueOf(f);
              return (
                <Pressable
                  key={f.key}
                  onPress={f.editable ? () => open(f) : undefined}
                  disabled={!f.editable}
                  accessibilityRole={f.editable ? "button" : "text"}
                  accessibilityLabel={`${f.label}: ${value || "not set"}`}
                  accessibilityHint={f.editable ? "Edit" : undefined}
                  className={`flex-row items-start gap-3.5 px-4 py-3.5 active:bg-surface-secondary ${i > 0 ? "border-t border-border" : ""}`}
                >
                  <Ionicons name={f.icon} size={20} color={p.muted} style={{ marginTop: 9 }} />
                  <View className="min-w-0 flex-1">
                    <Text type="body-xs" className="text-muted">{f.label}</Text>
                    <Text type="body-sm" weight="medium" className={value ? "mt-0.5 text-foreground" : "mt-0.5 text-muted"} numberOfLines={3}>{value || "Not set"}</Text>
                    {f.note ? <Text type="body-xs" className="mt-1 text-muted">{f.note}</Text> : null}
                  </View>
                  {f.editable ? <Ionicons name="create-outline" size={19} color={p.accent} style={{ marginTop: 9 }} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      <Sheet isOpen={editing !== null} onOpenChange={(o) => { if (!o && !busy) setEditing(null); }}>
        {editing ? (
          <View className="gap-3">
            <SheetTitle>{editing.label}</SheetTitle>
            <TextInput
              value={draft}
              onChangeText={(t) => { setDraft(t); setError(null); }}
              placeholder={editing.placeholder}
              placeholderTextColor={p.placeholder}
              keyboardType={editing.keyboard ?? "default"}
              autoCapitalize={editing.key === "full_name" || editing.key === "city" ? "words" : "sentences"}
              multiline={editing.multiline}
              autoFocus
              accessibilityLabel={editing.label}
              maxFontSizeMultiplier={1.25}
              className="rounded-xl px-4 text-foreground"
              style={{ fontFamily: fonts.regular, fontSize: 15, minHeight: editing.multiline ? 88 : 46, paddingVertical: 12, borderWidth: 1, borderColor: error ? p.danger : p.border, backgroundColor: p.surface, textAlignVertical: editing.multiline ? "top" : "center" }}
            />
            {error ? <Text type="body-xs" accessibilityLiveRegion="polite" className="text-danger">{error}</Text> : editing.note ? <Text type="body-xs" className="text-muted">{editing.note}</Text> : null}
            <View className="mt-1 flex-row gap-2">
              <Button className="flex-1" variant="secondary" disabled={busy} onPress={() => setEditing(null)}>Cancel</Button>
              <Button className="flex-1" loading={busy} disabled={draft.trim() === valueOf(editing).trim()} onPress={save}>Save</Button>
            </View>
          </View>
        ) : null}
      </Sheet>
    </AppScreen>
  );
}
