import React, { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";

import { AppScreen } from "@/components/app-screen";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { ClassCard } from "@/components/class-card";
import { usePalette } from "@/hooks/use-palette";
import { elevation } from "@/lib/theme";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTitle } from "@/components/ui/sheet";
import { EmptyState } from "@/components/empty-state";
import { useGet } from "@/hooks/use-api";
import { api, ApiError } from "@/lib/api";
import { formatTime, formatDay } from "@/lib/format";
import type { ClassSessionOut, MyBookingOut } from "@/types/api";

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Seven-day picker: black pill for the selected day, a dot on days with classes. */
function WeekStrip({ days, selected, onSelect, hasClasses }: { days: Date[]; selected: string; onSelect: (k: string) => void; hasClasses: (k: string) => boolean }) {
  const palette = usePalette();
  return (
    <View className="mb-5 flex-row justify-between gap-1.5" accessibilityRole="tablist">
      {days.map((d) => {
        const k = dayKey(d);
        const on = k === selected;
        const dot = hasClasses(k);
        return (
          <Pressable
            key={k}
            onPress={() => onSelect(k)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}${dot ? "" : ", no classes"}`}
            className={`min-h-[68px] flex-1 items-center justify-center rounded-full py-2 ${on ? "bg-ink" : "bg-surface"}`}
            style={on ? { backgroundColor: palette.ink } : elevation.card}
          >
            <Text type="body-xs" maxFontSizeMultiplier={1.2} style={{ color: on ? palette.inkForeground : palette.muted }}>
              {d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 3)}
            </Text>
            <Text type="body" weight="bold" maxFontSizeMultiplier={1.2} className="tabular-nums" style={{ color: on ? palette.inkForeground : palette.foreground }}>
              {d.getDate()}
            </Text>
            <View className="mt-0.5 h-1 w-1 rounded-full" style={{ backgroundColor: dot ? (on ? palette.lime : palette.accent) : "transparent" }} />
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Screen_classes() {
  const sessions = useGet<ClassSessionOut[]>("/classes", ["class.changed"]);
  const mine = useGet<MyBookingOut[]>("/classes/my-bookings", ["class.changed"]);
  const [selected, setSelected] = useState<ClassSessionOut | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justBooked, setJustBooked] = useState(false);
  const [now] = useState(() => Date.now());

  const future = React.useMemo(
    () => (sessions.data ?? []).filter((s) => !s.cancelled && new Date(s.ends_at ?? s.starts_at).getTime() > now - 3600e3),
    [sessions.data, now],
  );
  const byDay = useMemo(() => {
    const map = new Map<string, ClassSessionOut[]>();
    for (const x of future) {
      const k = dayKey(new Date(x.starts_at));
      map.set(k, [...(map.get(k) ?? []), x]);
    }
    for (const list of map.values()) list.sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    return map;
  }, [future]);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => new Date(now + i * 86400e3)), [now]);
  const [day, setDay] = useState<string | null>(null);
  // Default to the first day in the strip that has classes.
  const activeDay = day ?? days.map(dayKey).find((k) => byDay.has(k)) ?? dayKey(days[0]);
  const dayList = byDay.get(activeDay) ?? [];
  const nextDay = [...byDay.keys()].sort().find((k) => k > activeDay) ?? null;

  const bookedIds = useMemo(
    () => new Set((mine.data ?? []).filter((b) => b.status === "booked").map((b) => b.class_session.id)),
    [mine.data],
  );

  const refresh = () => {
    sessions.refetch();
    mine.refetch();
  };

  const openSheet = (s: ClassSessionOut) => {
    setSelected(s);
    setError(null);
    setJustBooked(false);
  };

  const myBooking = selected ? (mine.data ?? []).find((b) => b.class_session.id === selected.id && b.status === "booked") : null;
  const isMine = selected ? bookedIds.has(selected.id) : false;
  const full = selected ? selected.booked_count >= selected.capacity : false;

  const book = async () => {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      await api.post("/classes/book", { class_session_id: selected.id }, { idempotent: true });
      setJustBooked(true);
      setSelected(null);
      refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not book.");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (!selected || !myBooking) return;
    setBusy(true);
    setError(null);
    try {
      await api.del(`/classes/bookings/${myBooking.booking_id}`);
      setSelected(null);
      refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not cancel booking.");
    } finally {
      setBusy(false);
    }
  };

  const loading = sessions.loading && !sessions.data;

  return (
    <AppScreen
      title="Classes"
      subtitle="Book your next session"
    >
      {justBooked ? <View className="mb-4"><Alert type="success" message="Your class is booked. See you there!" onDismiss={() => setJustBooked(false)} /></View> : null}
      {loading ? (
        <DashboardSkeleton variant="cards" />
      ) : sessions.error ? (
        <DashboardError message={sessions.error} onRetry={refresh} />
      ) : future.length === 0 ? (
        <EmptyState title="No upcoming classes" message="Check back soon — new sessions are added here." icon="figure.run" />
      ) : (
        <>
          <WeekStrip days={days} selected={activeDay} onSelect={setDay} hasClasses={(k) => byDay.has(k)} />
          {dayList.length === 0 ? (
            <EmptyState
              title="Nothing on this day"
              message={nextDay ? `The next classes are on ${formatDay(byDay.get(nextDay)![0].starts_at)}.` : "Check back soon — new sessions are added here."}
              icon="calendar"
              action={nextDay ? <Button variant="secondary" onPress={() => setDay(nextDay)}>Show that day</Button> : undefined}
            />
          ) : (
            <View className="gap-3">
              {dayList.map((s) => (
                <ClassCard key={s.id} session={s} booked={bookedIds.has(s.id)} onPress={() => openSheet(s)} />
              ))}
            </View>
          )}
        </>
      )}

      <Sheet isOpen={selected !== null} onOpenChange={(o: boolean) => { if (!o) setSelected(null); }}>
        {selected && (
          <>
            <SheetTitle>{selected.title}</SheetTitle>
            <View className="gap-2.5 rounded-xl bg-surface-secondary p-4">
              <Row label="Day" value={formatDay(selected.starts_at)} />
              <Row label="Starts" value={formatTime(selected.starts_at)} />
              <Row label="Capacity" value={`${selected.booked_count} / ${selected.capacity} booked`} />
            </View>
            {selected.trainer_checked_in ? (
              <Text type="body-xs" className="text-success">Trainer checked in</Text>
            ) : null}
            {error ? <Alert type="error" message={error} onDismiss={() => setError(null)} /> : null}

            {isMine ? (
              <Button variant="secondary" loading={busy} onPress={cancel}>
                Cancel my booking
              </Button>
            ) : (
              <Button loading={busy} onPress={book} disabled={full}>
                {full ? "Class is full" : "Book this class"}
              </Button>
            )}
          </>
        )}
      </Sheet>
    </AppScreen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between">
      <Text type="body-sm" color="muted">{label}</Text>
      <Text type="body" weight="medium" className="text-foreground">{value}</Text>
    </View>
  );
}
