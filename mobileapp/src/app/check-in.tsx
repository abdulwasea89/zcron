import React, { useEffect, useRef, useState } from "react";
import { Pressable, TextInput, View, StyleSheet } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import { AppScreen } from "@/components/app-screen";
import { FloatingSheet } from "@/components/floating-sheet";
import { EmptyState } from "@/components/empty-state";
import { Text } from "@/components/ui/text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTitle } from "@/components/ui/sheet";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { api, ApiError } from "@/lib/api";
import { formatTime, money } from "@/lib/format";
import { memberStatusTone } from "@/components/status-chip";
import { fonts } from "@/lib/theme";
import { PASS_PREFIX } from "@/lib/pass";

interface MemberHit {
  member_id: string;
  member_name: string | null;
  member_email: string | null;
  member_status: string;
  phone: string | null;
  payment_due: boolean;
  amount_due: number | null;
  currency: string | null;
  hint: string | null;
}

interface Visit {
  id: string;
  member_id: string;
  member_name: string | null;
  checked_in_at: string;
  method: string;
  membership_status: string | null;
  payment_due: boolean;
  amount_due?: number | null;
  currency?: string | null;
  hint: string | null;
  // Only on a fresh check-in response:
  birthday_today?: boolean;
  days_since_last_visit?: number | null;
  at_risk?: boolean;
  credit_consumed?: boolean;
  access_warning?: string | null;
  already_checked_in?: boolean;
}

const METHOD_LABEL: Record<string, string> = { manual: "Front desk", qr: "Pass scan", app: "Member app", card: "Card", biometric: "Biometric" };

function lastVisitLabel(days: number | null | undefined) {
  if (days == null) return "First visit";
  if (days === 0) return "Earlier today";
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}

/** One visit in detail: the outcome banner, then status, dues and history. */
function VisitDetails({ visit, onClose }: { visit: Visit; onClose: () => void }) {
  const p = usePalette();
  const name = visit.member_name ?? "Member";
  const warn = visit.access_warning;
  const repeat = visit.already_checked_in;
  const tone = warn ? p.danger : repeat || visit.payment_due ? p.warning : p.success;
  const headline = warn ? "Check-in needs attention" : repeat ? "Already checked in today" : "Checked in";
  const rows: { label: string; value: string; color?: string }[] = [
    { label: "Time", value: formatTime(visit.checked_in_at) },
    { label: "How", value: METHOD_LABEL[visit.method] ?? visit.method },
    ...(visit.membership_status ? [{ label: "Membership", value: visit.membership_status.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) }] : []),
    { label: "Payment", value: visit.payment_due ? (visit.amount_due ? `${money(visit.amount_due, visit.currency)} due` : "Payment due") : "Paid up", color: visit.payment_due ? p.warning : undefined },
    ...(visit.days_since_last_visit !== undefined ? [{ label: "Last visit", value: lastVisitLabel(visit.days_since_last_visit) }] : []),
    ...(visit.credit_consumed ? [{ label: "Visit pack", value: "1 visit used" }] : []),
  ];
  return (
    <View>
      <View className="items-center pb-4 pt-1">
        <View className="h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: `${tone}22` }}>
          <Ionicons name={warn ? "alert" : repeat ? "time-outline" : "checkmark"} size={28} color={tone} />
        </View>
        <Text type="body" weight="semibold" className="mt-3 text-foreground">{name}</Text>
        <Text type="body-xs" weight="medium" style={{ color: tone }}>{headline}</Text>
        {warn || (repeat && visit.hint) ? <Text type="body-xs" className="mt-1 text-center text-muted">{warn ?? visit.hint}</Text> : null}
        {visit.birthday_today ? <Text type="body-xs" className="mt-1 text-muted">It’s their birthday today 🎂</Text> : null}
        {visit.at_risk ? <Text type="body-xs" className="mt-1 text-muted">Hasn’t been in for a while — worth a hello.</Text> : null}
      </View>
      <View className="overflow-hidden rounded-2xl" style={{ borderWidth: 1, borderColor: p.border }}>
        {rows.map((r, i) => (
          <View key={r.label} className={`flex-row items-center justify-between px-4 py-3 ${i > 0 ? "border-t border-border" : ""}`}>
            <Text type="body-sm" className="text-muted">{r.label}</Text>
            <Text type="body-sm" weight="medium" style={{ color: r.color ?? p.foreground }}>{r.value}</Text>
          </View>
        ))}
      </View>
      <View className="mt-4 flex-row gap-2">
        <Pressable onPress={() => { onClose(); router.push(`/members/${visit.member_id}`); }} accessibilityRole="button" className="h-11 flex-1 items-center justify-center rounded-full bg-surface-secondary active:opacity-70">
          <Text type="body-sm" weight="semibold" className="text-foreground">View member</Text>
        </Pressable>
        <Pressable onPress={onClose} accessibilityRole="button" className="h-11 flex-1 items-center justify-center rounded-full active:opacity-80" style={{ backgroundColor: p.ink }}>
          <Text type="body-sm" weight="semibold" style={{ color: p.inkForeground }}>Done</Text>
        </Pressable>
      </View>
    </View>
  );
}

/**
 * Front-desk check-in: search a member (name, email, phone) or scan their
 * pass. Each member checks in once a day; a repeat shows when they first came
 * in instead of logging another visit. Tap any visit for its details.
 */
export default function CheckInScreen() {
  const p = usePalette();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<MemberHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<Visit | null>(null);
  const [scanning, setScanning] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const scanLock = useRef(false);
  const today = useGet<Visit[]>("/attendance/today", ["attendance.recorded"]);
  const visits = today.data ?? [];
  const inToday = new Map(visits.map((v) => [v.member_id, v]));

  // Debounced search as you type.
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setHits(null); return; }
    let cancelled = false;
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const rows = await api.get<MemberHit[]>(`/attendance/members?q=${encodeURIComponent(term)}`);
        if (!cancelled) setHits(rows);
      } catch {
        if (!cancelled) setHits([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(t); };
  }, [q]);

  const checkIn = async (memberId: string, method: "manual" | "qr") => {
    setBusyId(memberId);
    setError(null);
    try {
      const v = await api.post<Visit>("/attendance/check-in", { member_id: memberId, method }, { idempotent: true });
      setDetails(v);
      setQ("");
      setHits(null);
      if (!v.already_checked_in) today.mutate((list) => [v, ...(list ?? [])]);
      today.refetch();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't check in. Try again.");
    } finally {
      setBusyId(null);
    }
  };

  const startScan = async () => {
    if (!permission?.granted) {
      const r = await requestPermission();
      if (!r.granted) {
          setError("Camera access is needed to scan passes. You can still search by name.");
        return;
      }
    }
    scanLock.current = false;
    setScanning(true);
  };

  const onScan = ({ data }: { data: string }) => {
    if (scanLock.current) return;
    if (!data.startsWith(PASS_PREFIX)) {
      setError("That code isn't an Zcron member pass.");
      return;
    }
    scanLock.current = true;
    setScanning(false);
    checkIn(data.slice(PASS_PREFIX.length), "qr");
  };

  return (
    <AppScreen title="Check in" showBackButton onRefresh={today.refetch}>
      <View className="mb-4 flex-row gap-2">
        <View className="h-11 flex-1 flex-row items-center gap-2 rounded-full bg-surface px-4" style={{ borderWidth: 1, borderColor: p.border }}>
          <Ionicons name="search" size={16} color={p.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Name, email or phone" placeholderTextColor={p.placeholder} autoCorrect={false} accessibilityLabel="Search members" maxFontSizeMultiplier={1.25} className="flex-1 text-foreground" style={{ fontFamily: fonts.regular, fontSize: 14, paddingVertical: 8 }} />
          {q ? <Pressable onPress={() => setQ("")} hitSlop={8} accessibilityLabel="Clear search"><Ionicons name="close-circle" size={17} color={p.muted} /></Pressable> : null}
        </View>
        <Pressable onPress={startScan} accessibilityRole="button" accessibilityLabel="Scan member pass" className="h-11 flex-row items-center gap-1.5 rounded-full px-4 active:opacity-80" style={{ backgroundColor: p.ink }}>
          <Ionicons name="qr-code-outline" size={17} color={p.inkForeground} />
          <Text type="body-xs" weight="semibold" style={{ color: p.inkForeground }}>Scan</Text>
        </Pressable>
      </View>

      {error ? (
        <Pressable onPress={() => setError(null)} accessibilityRole="alert" className="mb-4 flex-row items-start gap-2 rounded-2xl px-4 py-3" style={{ borderWidth: 1, borderColor: p.danger }}>
          <Ionicons name="alert-circle" size={17} color={p.danger} />
          <Text type="body-sm" className="flex-1 text-foreground">{error}</Text>
        </Pressable>
      ) : null}

      {hits !== null ? (
        <View className="mb-6">
          <Text type="body-xs" weight="semibold" className="mb-2 ml-1 text-muted">{searching ? "Searching…" : `${hits.length} result${hits.length === 1 ? "" : "s"}`}</Text>
          {hits.length === 0 && !searching ? (
            <EmptyState title="No members found" message="Try part of their name, email or phone number." icon="person" />
          ) : (
            <View className="overflow-hidden rounded-2xl bg-surface" style={{ borderWidth: 1, borderColor: p.border }}>
              {hits.map((m, i) => {
                const visit = inToday.get(m.member_id);
                return (
                  <View key={m.member_id} className={`flex-row items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-border" : ""}`}>
                    <View className="min-w-0 flex-1">
                      <Text type="body-sm" weight="semibold" className="text-foreground" numberOfLines={1}>{m.member_name ?? m.member_email}</Text>
                      <View className="mt-1 flex-row flex-wrap items-center gap-1.5">
                        <Badge tone={memberStatusTone(m.member_status)} label={m.member_status.replace(/_/g, " ")} />
                        {m.payment_due ? <Badge tone="warning" label={m.amount_due ? `Due ${money(m.amount_due, m.currency)}` : "Payment due"} /> : null}
                      </View>
                    </View>
                    {visit ? (
                      <Pressable onPress={() => setDetails(visit)} accessibilityRole="button" className="items-end active:opacity-60">
                        <Text type="body-xs" weight="semibold" className="text-foreground">In at {formatTime(visit.checked_in_at)}</Text>
                        <Text type="body-xs" className="text-muted">Today</Text>
                      </Pressable>
                    ) : (
                      <Button size="sm" loading={busyId === m.member_id} onPress={() => checkIn(m.member_id, "manual")}>Check in</Button>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      ) : null}

      <View className="mb-2 flex-row items-end justify-between px-1">
        <Text type="body-sm" weight="semibold" className="text-foreground">Today</Text>
        <Text type="body-xs" className="text-muted">{visits.length} member{visits.length === 1 ? "" : "s"} in · once each per day</Text>
      </View>
      {visits.length === 0 ? (
        <EmptyState title="No check-ins yet today" message="Members you check in appear here. Tap one for details." icon="person.2" />
      ) : (
        <View className="overflow-hidden rounded-2xl bg-surface" style={{ borderWidth: 1, borderColor: p.border }}>
          {visits.map((v, i) => (
            <Pressable key={v.id} onPress={() => setDetails(v)} accessibilityRole="button" accessibilityHint="Shows visit details" className={`flex-row items-center gap-3 px-4 py-3 active:bg-surface-secondary ${i > 0 ? "border-t border-border" : ""}`}>
              <Text type="body-xs" weight="semibold" className="w-[58px] text-muted">{formatTime(v.checked_in_at)}</Text>
              <View className="min-w-0 flex-1">
                <Text type="body-sm" weight="medium" className="text-foreground" numberOfLines={1}>{v.member_name ?? "Member"}</Text>
                <Text type="body-xs" className="text-muted" numberOfLines={1}>{v.hint ?? METHOD_LABEL[v.method] ?? v.method}</Text>
              </View>
              {v.payment_due ? <Badge tone="warning" label="Payment due" /> : null}
              <Ionicons name="chevron-forward" size={15} color={p.muted} />
            </Pressable>
          ))}
        </View>
      )}

      <FloatingSheet open={details !== null} onClose={() => setDetails(null)} label="Visit details">
        {details ? <VisitDetails visit={details} onClose={() => setDetails(null)} /> : null}
      </FloatingSheet>

      <Sheet isOpen={scanning} onOpenChange={setScanning}>
        <SheetTitle>Scan member pass</SheetTitle>
        <View className="mt-2 overflow-hidden rounded-2xl" style={{ height: 300, backgroundColor: "#000" }}>
          {scanning ? (
            <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={onScan} />
          ) : null}
        </View>
        <Text type="body-sm" className="mt-3 text-center text-muted">Point the camera at the QR code on the member’s pass.</Text>
      </Sheet>
    </AppScreen>
  );
}
