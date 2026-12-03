import React, { useEffect, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { AppScreen } from "@/components/app-screen";
import { SectionCard } from "@/components/section-card";
import { SummaryCard } from "@/components/summary-card";
import { EmptyState } from "@/components/empty-state";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { Text } from "@/components/ui/text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTitle } from "@/components/ui/sheet";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { api, ApiError } from "@/lib/api";
import { formatDay, money } from "@/lib/format";
import { elevation, fonts } from "@/lib/theme";
import type { OrganizationOut } from "@/types/api";

interface PayStatement {
  payroll_run_id: string;
  period_start: string;
  period_end: string;
  run_status: string;
  paid_at: string | null;
  fixed: number;
  hourly_amount: number;
  hours_worked: number;
  class_amount: number;
  classes_taught: number;
  commission_amount: number;
  bonus: number;
  deductions: number;
  advance_repayment: number;
  net: number;
  payout_method: string;
  payout_reference?: string | null;
}

interface Advance {
  id: string;
  amount: number;
  status: string;
  repayment_per_period: number;
  repaid_amount: number;
  remaining: number;
  reason?: string | null;
  requested_at: string;
}

const ADVANCE_TONE: Record<string, "warning" | "success" | "danger" | "neutral"> = {
  requested: "warning", approved: "success", rejected: "danger", repaid: "neutral",
};

function period(s: PayStatement) {
  const start = new Date(s.period_start);
  return start.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

/**
 * Staff pay: every finalized pay statement (net up front, the full breakdown
 * one tap away) and pay advances — request one and watch it being repaid.
 * Payroll itself is run on the web portal; this is the staff member's view.
 */
export default function PayScreen() {
  const p = usePalette();
  const params = useLocalSearchParams<{ advance?: string }>();
  const org = useGet<OrganizationOut>("/organizations/me");
  const statements = useGet<PayStatement[]>("/payroll/me", ["payroll.changed"]);
  const advances = useGet<Advance[]>("/payroll/advances/me", ["payroll.changed"]);
  const currency = org.data?.default_currency || org.data?.currency || "USD";

  const [open, setOpen] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [amount, setAmount] = useState("");
  const [perPeriod, setPerPeriod] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Home's "Request advance" shortcut lands here with ?advance=1.
  useEffect(() => {
    if (params.advance === "1") {
      setRequesting(true);
      router.setParams({ advance: undefined });
    }
  }, [params.advance]);

  const list = statements.data ?? [];
  const latest = list[0];
  const valid = (v: string) => /^\d+(\.\d{1,2})?$/.test(v) && Number(v) > 0;
  const canRequest = valid(amount) && valid(perPeriod) && Number(perPeriod) <= Number(amount);

  const requestAdvance = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.post("/payroll/advances", { amount: Number(amount), repayment_per_period: Number(perPeriod), reason: reason.trim() || null }, { idempotent: true });
      setRequesting(false);
      setAmount(""); setPerPeriod(""); setReason("");
      setNotice("Advance requested — the owner will review it.");
      advances.refetch();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't send the request. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const loading = statements.loading && !statements.data;
  const err = statements.error ?? advances.error;

  return (
    <AppScreen title="Pay" subtitle="Your pay statements and advances" onRefresh={() => { statements.refetch(); advances.refetch(); }}>
      {loading ? (
        <DashboardSkeleton variant="detail" />
      ) : err ? (
        <DashboardError message={err} onRetry={() => { statements.refetch(); advances.refetch(); }} />
      ) : (
        <View>
          {notice ? (
            <Pressable onPress={() => setNotice(null)} className="mb-4 flex-row items-center gap-2 rounded-2xl bg-surface px-4 py-3" style={elevation.card}>
              <Ionicons name="checkmark-circle" size={18} color={p.success} />
              <Text type="body-sm" weight="medium" className="flex-1 text-foreground">{notice}</Text>
            </Pressable>
          ) : null}

          {latest ? (
            <View className="mb-6">
              <SummaryCard label={`Last pay · ${period(latest)}`} title={money(latest.net, currency)} description={latest.paid_at ? `Paid ${formatDay(latest.paid_at)} by ${latest.payout_method.replace(/_/g, " ")}` : "Finalized, payment pending"} />
            </View>
          ) : null}

          <SectionCard title="Pay statements">
            {list.length === 0 ? (
              <EmptyState title="No pay statements yet" message="Each pay period appears here once payroll is finalized." icon="banknote" />
            ) : (
              <View className="overflow-hidden rounded-2xl bg-surface" style={elevation.card}>
                {list.map((s, i) => {
                  const expanded = open === s.payroll_run_id;
                  const rows: [string, number | string][] = [
                    ["Base salary", s.fixed],
                    [`Hourly · ${s.hours_worked} h`, s.hourly_amount],
                    [`Classes · ${s.classes_taught}`, s.class_amount],
                    ["Commission", s.commission_amount],
                    ["Bonus", s.bonus],
                    ["Deductions", -s.deductions],
                    ["Advance repayment", -s.advance_repayment],
                  ];
                  return (
                    <View key={s.payroll_run_id} className={i > 0 ? "border-t border-border" : ""}>
                      <Pressable onPress={() => setOpen(expanded ? null : s.payroll_run_id)} accessibilityRole="button" accessibilityState={{ expanded }} className="min-h-[56px] flex-row items-center gap-3 px-4 py-3 active:bg-surface-secondary">
                        <View className="min-w-0 flex-1">
                          <Text type="body" weight="medium" className="text-foreground">{period(s)}</Text>
                          <Text type="body-xs" className="text-muted">{s.paid_at ? `Paid ${formatDay(s.paid_at)}` : s.run_status}</Text>
                        </View>
                        <Text style={{ fontFamily: fonts.semibold, fontSize: 15 }} className="text-foreground">{money(s.net, currency)}</Text>
                        <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={16} color={p.muted} />
                      </Pressable>
                      {expanded ? (
                        <View className="gap-1.5 bg-surface-secondary px-4 py-3">
                          {rows.filter(([, v]) => Number(v) !== 0).map(([label, v]) => (
                            <View key={label} className="flex-row justify-between">
                              <Text type="body-sm" className="text-muted">{label}</Text>
                              <Text type="body-sm" className="text-foreground">{Number(v) < 0 ? "−" : ""}{money(Math.abs(Number(v)), currency)}</Text>
                            </View>
                          ))}
                          <View className="mt-1 flex-row justify-between border-t border-border pt-2">
                            <Text type="body-sm" weight="semibold" className="text-foreground">Net pay</Text>
                            <Text type="body-sm" weight="semibold" className="text-foreground">{money(s.net, currency)}</Text>
                          </View>
                          {s.payout_reference ? <Text type="body-xs" className="text-muted">Reference {s.payout_reference}</Text> : null}
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            )}
          </SectionCard>

          <SectionCard
            title="Advances"
            action={
              <Pressable onPress={() => setRequesting(true)} accessibilityRole="button" className="min-h-9 justify-center rounded-full bg-surface px-3.5 active:opacity-60">
                <Text type="body-xs" weight="semibold" className="text-foreground">Request</Text>
              </Pressable>
            }
          >
            {(advances.data ?? []).length === 0 ? (
              <EmptyState title="No advances" message="Need part of your pay early? Request an advance — it's paid back from future payroll." icon="banknote" />
            ) : (
              <View className="gap-3">
                {(advances.data ?? []).map((a) => {
                  const pct = a.amount > 0 ? Math.min(100, Math.round((a.repaid_amount / a.amount) * 100)) : 0;
                  return (
                    <View key={a.id} className="rounded-2xl bg-surface p-4" style={elevation.card}>
                      <View className="flex-row items-center justify-between">
                        <Text style={{ fontFamily: fonts.semibold, fontSize: 17 }} className="text-foreground">{money(a.amount, currency)}</Text>
                        <Badge tone={ADVANCE_TONE[a.status] ?? "neutral"} label={a.status} />
                      </View>
                      <Text type="body-xs" className="mt-0.5 text-muted">{a.reason ? `${a.reason} · ` : ""}requested {formatDay(a.requested_at)}</Text>
                      {a.status === "approved" || a.status === "repaid" ? (
                        <View className="mt-3 gap-1.5">
                          <View className="h-1.5 overflow-hidden rounded-full bg-surface-tertiary">
                            <View className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                          </View>
                          <Text type="body-xs" className="text-muted">{money(a.repaid_amount, currency)} repaid · {money(a.remaining, currency)} left · {money(a.repayment_per_period, currency)} per pay period</Text>
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            )}
          </SectionCard>
        </View>
      )}

      <Sheet isOpen={requesting} onOpenChange={(o) => { if (!busy) setRequesting(o); }}>
        <View className="gap-3">
          <SheetTitle>Request an advance</SheetTitle>
          <Text type="body-sm" className="-mt-1 text-muted">If approved, it’s paid out now and taken back from your next pay periods.</Text>
          {[
            { label: `Amount (${currency})`, value: amount, set: setAmount, hint: "e.g. 300" },
            { label: `Repay per pay period (${currency})`, value: perPeriod, set: setPerPeriod, hint: "e.g. 100" },
          ].map((f) => (
            <View key={f.label}>
              <Text type="body-sm" weight="semibold" className="mb-1.5 text-foreground">{f.label}</Text>
              <TextInput value={f.value} onChangeText={(t) => { f.set(t.replace(/[^\d.]/g, "")); setError(null); }} keyboardType="decimal-pad" placeholder={f.hint} placeholderTextColor={p.placeholder} accessibilityLabel={f.label} maxFontSizeMultiplier={1.25} className="min-h-[46px] rounded-xl px-4 text-foreground" style={{ fontFamily: fonts.medium, fontSize: 15, borderWidth: 1, borderColor: p.border, backgroundColor: p.surface }} />
            </View>
          ))}
          <TextInput value={reason} onChangeText={setReason} placeholder="Reason (optional)" placeholderTextColor={p.placeholder} accessibilityLabel="Reason" maxLength={500} maxFontSizeMultiplier={1.25} className="min-h-[46px] rounded-xl px-4 text-foreground" style={{ fontFamily: fonts.regular, fontSize: 15, borderWidth: 1, borderColor: p.border, backgroundColor: p.surface }} />
          {amount && perPeriod && Number(perPeriod) > Number(amount) ? <Text type="body-xs" className="text-danger">The repayment per period can’t be more than the advance.</Text> : null}
          {error ? <Text type="body-sm" accessibilityLiveRegion="polite" className="text-danger">{error}</Text> : null}
          <View className="mt-1 flex-row gap-2">
            <Button className="flex-1" variant="secondary" disabled={busy} onPress={() => setRequesting(false)}>Cancel</Button>
            <Button className="flex-1" loading={busy} disabled={!canRequest} onPress={requestAdvance}>Request</Button>
          </View>
        </View>
      </Sheet>
    </AppScreen>
  );
}
