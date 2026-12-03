import React, { useMemo, useState } from "react";
import { Pressable, View, useColorScheme } from "react-native";
import { Text } from "@/components/ui/text";

import { elevation, getTone, summaryPalette } from "@/lib/theme";
import { AppScreen } from "@/components/app-screen";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { EmptyState } from "@/components/empty-state";
import { Icon } from "@/components/icon";
import type { IconName } from "@/components/icon";
import { SummaryCard } from "@/components/summary-card";
import { useGet } from "@/hooks/use-api";
import { money, formatDay } from "@/lib/format";
import { humanize } from "@/components/status-chip";
import type { OrganizationOut, PaymentOut } from "@/types/api";

function monthKey(iso: string) {
  return iso.slice(0, 7);
}

function monthLabel(key: string) {
  const d = new Date(`${key}-01T00:00:00`);
  return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

function statusTone(status: string): "success" | "warning" | "danger" | "neutral" {
  switch (status) {
    case "succeeded":
      return "success";
    case "pending":
      return "warning";
    case "failed":
      return "danger";
    default:
      return "neutral";
  }
}

const METHOD_LABEL: Record<string, string> = {
  card: "Card payment",
  cash: "Cash at the desk",
  bank_transfer: "Bank transfer",
  mobile_wallet: "Mobile wallet",
};

function methodIcon(method: string): { ios: IconName; android: string } {
  switch (method) {
    case "cash":
      return { ios: "banknote", android: "payments" };
    case "bank_transfer":
      return { ios: "building.columns", android: "account_balance" };
    case "mobile_wallet":
      return { ios: "iphone", android: "smartphone" };
    default:
      return { ios: "creditcard", android: "credit_card" };
  }
}

export default function Screen_payments() {
  const isDark = useColorScheme() === "dark";
  const org = useGet<OrganizationOut>("/organizations/me", ["payment.recorded", "membership.changed"]);
  const payments = useGet<PaymentOut[]>("/payments/my", ["payment.recorded"]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const currency = org.data?.default_currency || org.data?.currency || "USD";
  const data = payments.data;

  const total = useMemo((): number => (data ?? []).reduce((sum, p) => sum + p.amount - (p.refunded_amount ?? 0), 0), [data]);
  const groups = useMemo(() => {
    const map = new Map<string, PaymentOut[]>();
    for (const p of data ?? []) {
      const key = monthKey(p.paid_at ?? p.created_at);
      const arr = map.get(key) ?? [];
      arr.push(p);
      map.set(key, arr);
    }
    return Array.from(map.entries());
  }, [data]);

  return (
    <AppScreen
      title="Payments"
      subtitle="Your payment history"
    >
      {payments.loading && !payments.data ? (
        <DashboardSkeleton variant="detail" />
      ) : payments.error ? (
        <DashboardError message={payments.error} onRetry={() => { payments.refetch(); org.refetch(); }} />
      ) : (data?.length ?? 0) === 0 ? (
        <EmptyState title="No payments yet" message="Your membership payments will appear here." icon="creditcard" />
      ) : (
        <>
          <View className="mb-7">
            <SummaryCard
              label="Total paid"
              title={money(total, currency)}
              description={`${data?.length ?? 0} payment${(data?.length ?? 0) === 1 ? "" : "s"} recorded`}
              trailing={
                <View className="h-9 w-9 items-center justify-center rounded-full" style={{ backgroundColor: summaryPalette.control }}>
                  <Icon name="creditcard" android="credit_card" size={17} color={summaryPalette.accent} />
                </View>
              }
            />
          </View>

          {groups.map(([month, items]) => (
            <View key={month} className="mb-6">
              <Text accessibilityRole="header" type="body-sm" weight="semibold" className="mb-2.5 ml-1 text-muted">{monthLabel(month)}</Text>
              <View className="overflow-hidden rounded-2xl bg-surface" style={[{ borderCurve: "continuous" }, elevation.card]}>
                {items.map((p, i) => {
                  const icon = methodIcon(p.method);
                  const expanded = expandedId === p.id;
                  return (
                    <View
                      key={p.id}
                      className="border-border"
                      style={{ borderTopWidth: i > 0 ? 1 : 0 }}
                    >

                        <Pressable
                          onPress={() => setExpandedId(expanded ? null : p.id)}
                          accessibilityRole="button"
                          accessibilityState={{ expanded }}
                          accessibilityLabel={`${METHOD_LABEL[p.method] ?? humanize(p.method)}, ${money(p.amount, currency)}, ${formatDay(p.paid_at ?? p.created_at)}, ${humanize(p.status)}`}
                          accessibilityHint={expanded ? "Hide payment details" : "Show payment details"}
                          className="min-h-[72px] flex-row items-center gap-3 px-[18px] py-3.5 active:bg-surface-secondary"
                        >
                          <View className="h-11 w-11 items-center justify-center rounded-full bg-surface-secondary">
                            <Icon name={icon.ios} android={icon.android} size={18} className="text-muted" />
                          </View>
                          <View className="min-w-0 flex-1">
                            <Text type="body" weight="medium" className="text-foreground" numberOfLines={1}>
                              {METHOD_LABEL[p.method] ?? humanize(p.method)}
                            </Text>
                            <Text type="body-sm" className="text-muted">
                              {formatDay(p.paid_at ?? p.created_at)}
                            </Text>
                          </View>
                          <View className="items-end gap-1">
                            <Text type="body" weight="semibold" className={`tabular-nums ${p.status === "refunded" || p.status === "failed" ? "text-muted line-through" : "text-foreground"}`}>
                              {money(p.amount, currency)}
                            </Text>
                            {/* Success is the normal case; only exceptions are called out. */}
                            {p.status !== "succeeded" ? (
                              <Text type="body-xs" weight="semibold" style={{ color: getTone(isDark, statusTone(p.status)).ink }}>{humanize(p.status)}</Text>
                            ) : null}
                          </View>
                          <Icon name={expanded ? "chevron.up" : "chevron.down"} android={expanded ? "chevron_up" : "chevron_down"} size={16} className="text-muted" />
                        </Pressable>
                        {expanded ? (
                          <View className="gap-1.5 border-t border-border bg-surface-secondary px-4 py-3">
                            <Detail label="Method" value={humanize(p.method)} />
                            <Detail label="Type" value={humanize(p.kind ?? "member_fee")} />
                            <Detail label="Status" value={humanize(p.status)} />
                            {p.refunded_amount ? <Detail label="Refunded" value={money(p.refunded_amount, currency)} /> : null}
                          </View>
                        ) : null}

                    </View>
                  );
                })}
              </View>
            </View>
          ))}
        </>
      )}
    </AppScreen>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between">
      <Text type="body-sm" color="muted">{label}</Text>
      <Text type="body-sm" className="text-foreground">{value}</Text>
    </View>
  );
}
