import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Eyebrow } from "@/components/ui/typography";
import { fonts } from "@/lib/theme";
import { Text } from "@/components/ui/text";
import { AppScreen } from "@/components/app-screen";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { SectionCard } from "@/components/section-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useGet } from "@/hooks/use-api";
import { api, ApiError } from "@/lib/api";
import { formatDay } from "@/lib/format";
import type { OrganizationOut, ShiftOut } from "@/types/api";
import { userMessage } from "@/lib/errors";

function pad(n: number) {
  return n < 10 ? `0${n}` : String(n);
}

function formatClock(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function elapsedSeconds(sinceIso: string, now: number) {
  return Math.max(0, Math.floor((now - new Date(sinceIso).getTime()) / 1000));
}

export default function Screen_shift() {
  const org = useGet<OrganizationOut>("/organizations/me", ["gym_status.changed"]);
  const shift = useGet<ShiftOut | null>("/staff/shifts/current", ["shift.check_in", "shift.check_out"]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const onShift = Boolean(shift.data && !shift.data.checked_out_at);

  useEffect(() => {
    if (!onShift) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [onShift]);

  const liveSeconds = onShift && shift.data ? elapsedSeconds(shift.data.checked_in_at, now) : 0;
  const overtime = liveSeconds > 8 * 3600;

  const toggle = async () => {
    setBusy(true);
    setError(null);
    try {
      if (onShift) {
        await api.post<ShiftOut>("/staff/shifts/check-out", undefined, { idempotent: true });
      } else {
        await api.post<ShiftOut>("/staff/shifts/check-in", undefined, { idempotent: true });
      }
      shift.refetch();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : userMessage(e, "Something went wrong."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen
      title="Shift"
      subtitle={org.data?.name}
    >
      {shift.loading && !shift.data ? (
        <DashboardSkeleton variant="detail" />
      ) : shift.error ? (
        <DashboardError message={shift.error} onRetry={() => { shift.refetch(); org.refetch(); }} />
      ) : (
        <>
          <View className="mb-7 rounded-2xl bg-surface shadow-surface p-6">
            <View className="flex-row items-center justify-between">
              <Eyebrow>Your shift</Eyebrow>
              <Badge tone={onShift ? "success" : "neutral"} dot={onShift} label={onShift ? "On the clock" : "Not started"} />
            </View>
            <Text type="body-sm" className="mt-6 text-muted">{formatDay(new Date().toISOString())}</Text>
            <Text accessibilityRole="timer" maxFontSizeMultiplier={1.15} className="mt-2 text-foreground" style={{ fontFamily: fonts.semibold, fontSize: 38, lineHeight: 44, letterSpacing: -1.2, fontVariant: ["tabular-nums"] }}>
              {onShift ? formatClock(liveSeconds) : "00:00:00"}
            </Text>
            <Text type="body-sm" className={overtime ? "mt-1 text-danger" : "mt-1 text-muted"}>
              {onShift ? (overtime ? "Overtime · more than 8 hours" : "Time worked this shift") : "Check in when you’re ready to start."}
            </Text>
            <View className="mt-7">
              <Button size="lg" variant={onShift ? "secondary" : "primary"} loading={busy} onPress={toggle}>
                {onShift ? "Finish my shift" : "Start my shift"}
              </Button>
            </View>

            <View className="mt-4 flex-row items-center gap-2">
              {shift.data?.checked_out_at ? (
                <Text type="body-xs" color="muted">
                  Checked out at {new Date(shift.data.checked_out_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                </Text>
              ) : null}
            </View>
            {error ? (
              <Text type="body-xs" className="mt-2 text-danger">
                {error}
              </Text>
            ) : null}
          </View>

          <SectionCard title="What counts here">
            <View className="gap-3">
              <View className="flex-row items-start gap-3 rounded-xl bg-surface p-4">
                <Text className="w-6 text-center text-[15px]">⏱</Text>
                <View className="flex-1">
                  <Text type="body" weight="medium" className="text-foreground">
                    Paid time is tracked automatically
                  </Text>
                  <Text type="body-sm" color="muted" className="mt-0.5">
                    Check out when you finish — your hours feed payroll and show up on your pay stub.
                  </Text>
                </View>
              </View>
              <View className="flex-row items-start gap-3 rounded-xl bg-surface p-4">
                <Text className="w-6 text-center text-[15px]">📋</Text>
                <View className="flex-1">
                  <Text type="body" weight="medium" className="text-foreground">
                    Overtime flags after 8 hours
                  </Text>
                  <Text type="body-sm" color="muted" className="mt-0.5">
                    Anything past 8 hours is highlighted so your manager can review it before payroll locks.
                  </Text>
                </View>
              </View>
            </View>
          </SectionCard>
        </>
      )}
    </AppScreen>
  );
}