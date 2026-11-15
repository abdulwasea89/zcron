import React, { useEffect, useRef, useState } from "react";
import { Pressable, TextInput, View, StyleSheet } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";

import { AppScreen } from "@/components/app-screen";
import { SectionCard } from "@/components/section-card";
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
import { elevation, fonts } from "@/lib/theme";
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
  hint: string | null;
}

/**
 * Front-desk check-in: search a member (name, email, phone) or scan their
 * pass, check them in, and see today's visits. The backend flags anyone with
 * a payment due so it can be raised at the desk.
 */
export default function CheckInScreen() {
  const p = usePalette();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<MemberHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [scanning, setScanning] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const scanLock = useRef(false);
  const today = useGet<Visit[]>("/attendance/today", ["attendance.recorded"]);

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

  const checkIn = async (memberId: string, name: string | null, method: "manual" | "qr") => {
    setBusyId(memberId);
    try {
      const v = await api.post<Visit>("/attendance/check-in", { member_id: memberId, method }, { idempotent: true });
      setNotice({ ok: true, text: `${name ?? v.member_name ?? "Member"} checked in${v.payment_due ? " — payment due, please collect" : ""}.` });
      setQ("");
      setHits(null);
      today.refetch();
    } catch (e) {
      setNotice({ ok: false, text: e instanceof ApiError ? e.message : "Couldn't check in. Try again." });
    } finally {
      setBusyId(null);
    }
  };

  const startScan = async () => {
    if (!permission?.granted) {
      const r = await requestPermission();
      if (!r.granted) {
        setNotice({ ok: false, text: "Camera access is needed to scan passes. You can still search by name." });
        return;
      }
    }
    scanLock.current = false;
    setScanning(true);
  };

  const onScan = ({ data }: { data: string }) => {
    if (scanLock.current) return;
    if (!data.startsWith(PASS_PREFIX)) {
      setNotice({ ok: false, text: "That code isn't an Acron member pass." });
      return;
    }
    scanLock.current = true;
    setScanning(false);
    checkIn(data.slice(PASS_PREFIX.length), null, "qr");
  };

  return (
    <AppScreen title="Check in" subtitle="Search a member or scan their pass" showBackButton onRefresh={today.refetch}>
      <View className="mb-5 flex-row gap-2">
        <View className="min-h-[46px] flex-1 flex-row items-center gap-2 rounded-full bg-surface px-4" style={[{ borderWidth: 1, borderColor: p.border }]}>
          <Ionicons name="search" size={17} color={p.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Name, email or phone" placeholderTextColor={p.placeholder} autoCorrect={false} accessibilityLabel="Search members" maxFontSizeMultiplier={1.25} className="flex-1 text-foreground" style={{ fontFamily: fonts.regular, fontSize: 15, paddingVertical: 10 }} />
          {q ? <Pressable onPress={() => setQ("")} hitSlop={8} accessibilityLabel="Clear search"><Ionicons name="close-circle" size={17} color={p.muted} /></Pressable> : null}
        </View>
        <Pressable onPress={startScan} accessibilityRole="button" accessibilityLabel="Scan member pass" className="h-[46px] w-[46px] items-center justify-center rounded-full active:opacity-80" style={{ backgroundColor: p.ink }}>
          <Ionicons name="qr-code-outline" size={20} color={p.inkForeground} />
        </Pressable>
      </View>

      {notice ? (
        <Pressable onPress={() => setNotice(null)} className="mb-4 flex-row items-start gap-2 rounded-2xl bg-surface px-4 py-3" style={elevation.card}>
          <Ionicons name={notice.ok ? "checkmark-circle" : "alert-circle"} size={18} color={notice.ok ? p.success : p.danger} />
          <Text type="body-sm" weight="medium" accessibilityLiveRegion="polite" className="flex-1 text-foreground">{notice.text}</Text>
        </Pressable>
      ) : null}

      {hits !== null ? (
        <SectionCard title={searching ? "Searching…" : `${hits.length} result${hits.length === 1 ? "" : "s"}`}>
          {hits.length === 0 && !searching ? (
            <EmptyState title="No members found" message="Try part of their name, email or phone number." icon="person" />
          ) : (
            <View className="overflow-hidden rounded-2xl bg-surface" style={elevation.card}>
              {hits.map((m, i) => (
                <View key={m.member_id} className={`flex-row items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-border" : ""}`}>
                  <View className="min-w-0 flex-1">
                    <Text type="body" weight="medium" className="text-foreground" numberOfLines={1}>{m.member_name ?? m.member_email}</Text>
                    <View className="mt-1 flex-row flex-wrap items-center gap-1.5">
                      <Badge tone={memberStatusTone(m.member_status)} label={m.member_status.replace(/_/g, " ")} />
                      {m.payment_due ? <Badge tone="warning" label={m.amount_due ? `Due ${money(m.amount_due, m.currency)}` : "Payment due"} /> : null}
                    </View>
                  </View>
                  <Button loading={busyId === m.member_id} onPress={() => checkIn(m.member_id, m.member_name, "manual")} className="px-4">Check in</Button>
                </View>
              ))}
            </View>
          )}
        </SectionCard>
      ) : null}

      <SectionCard title={`Today · ${(today.data ?? []).length} visits`}>
        {(today.data ?? []).length === 0 ? (
          <EmptyState title="No check-ins yet today" message="Members you check in appear here with any payment flags." icon="person.2" />
        ) : (
          <View className="overflow-hidden rounded-2xl bg-surface" style={elevation.card}>
            {(today.data ?? []).map((v, i) => (
              <View key={v.id} className={`flex-row items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-border" : ""}`}>
                <Text type="body-sm" weight="semibold" className="w-[64px] text-muted">{formatTime(v.checked_in_at)}</Text>
                <View className="min-w-0 flex-1">
                  <Text type="body-sm" weight="medium" className="text-foreground" numberOfLines={1}>{v.member_name ?? "Member"}</Text>
                  {v.hint ? <Text type="body-xs" className="text-muted" numberOfLines={1}>{v.hint}</Text> : null}
                </View>
                {v.payment_due ? <Badge tone="warning" label="Payment due" /> : <Badge tone="neutral" label={v.method === "qr" ? "Pass" : "Desk"} />}
              </View>
            ))}
          </View>
        )}
      </SectionCard>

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
