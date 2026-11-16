import React, { useEffect, useRef, useState } from "react";
import type { TextInputInstance } from "react-native";
import { Pressable, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeIn } from "react-native-reanimated";

import { Text } from "@/components/ui/text";
import { AppScreen } from "@/components/app-screen";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { EmptyState } from "@/components/empty-state";
import { FloatingSheet } from "@/components/floating-sheet";
import { MonthCalendar } from "@/components/ui/month-calendar";
import { Alert } from "@/components/ui/alert";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { api, ApiError } from "@/lib/api";
import { fonts } from "@/lib/theme";
import { formatDay, formatTime } from "@/lib/format";
import type { TaskOut } from "@/types/api";

/* ── Deadlines ───────────────────────────────────────────────────────── */

function at(daysAhead: number, hour: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, 0, 0, 0);
  return d;
}

function quickDeadlines(): { key: string; label: string; date: Date | null }[] {
  const now = new Date();
  const today = at(0, 18);
  const toSat = (6 - now.getDay() + 7) % 7 || 7;
  return [
    { key: "none", label: "No date", date: null },
    ...(today > now ? [{ key: "today", label: "Today", date: today }] : []),
    { key: "tomorrow", label: "Tomorrow", date: at(1, 9) },
    { key: "weekend", label: "Weekend", date: at(toSat, 10) },
    { key: "week", label: "Next week", date: at(7, 9) },
  ];
}

const TIMES = [
  { label: "9 AM", h: 9 }, { label: "12 PM", h: 12 }, { label: "3 PM", h: 15 }, { label: "6 PM", h: 18 }, { label: "9 PM", h: 21 },
];

function describeDue(d: Date): string {
  const now = new Date();
  const tomorrow = new Date(now); tomorrow.setDate(now.getDate() + 1);
  const day = d.toDateString() === now.toDateString() ? "Today"
    : d.toDateString() === tomorrow.toDateString() ? "Tomorrow"
      : d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  return `${day} · ${d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
}

/** Due line on a task row, coloured by urgency. */
function DueTag({ iso, done }: { iso: string; done: boolean }) {
  const p = usePalette();
  const d = new Date(iso);
  const now = new Date();
  const overdue = !done && d < now;
  const today = d.toDateString() === now.toDateString();
  const color = done ? p.muted : overdue ? p.danger : today ? p.warning : p.muted;
  const label = overdue ? (today ? `Overdue · ${formatTime(iso)}` : `Overdue · ${formatDay(iso)}`) : describeDue(d);
  return (
    <View className="mt-1 flex-row items-center gap-1">
      <Ionicons name="time-outline" size={12} color={color} />
      <Text type="body-xs" weight={overdue || today ? "semibold" : "medium"} style={{ color }}>{label}</Text>
    </View>
  );
}

/* ── Task form (create + edit) ───────────────────────────────────────── */

interface Draft { title: string; description: string; deadline: Date | null }

function TaskForm({ initial, editing, onSave, onDelete, onCancel }: {
  initial: Draft;
  editing: boolean;
  onSave: (d: Draft) => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const p = usePalette();
  const [draft, setDraft] = useState<Draft>(initial);
  const [step, setStep] = useState<"form" | "date">("form");
  const [quick, setQuick] = useState(initial.deadline ? "custom" : "none");
  const titleRef = useRef<TextInputInstance>(null);

  // Focus the title only once the sheet is open — never on page load.
  useEffect(() => {
    if (editing) return;
    const t = setTimeout(() => titleRef.current?.focus(), 320);
    return () => clearTimeout(t);
  }, [editing]);

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const chip = (key: string, label: string, on: boolean, onPress: () => void, icon?: keyof typeof Ionicons.glyphMap) => (
    <Pressable key={key} onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected: on }} className="h-8 flex-row items-center gap-1 rounded-full px-3 active:opacity-70" style={{ backgroundColor: on ? p.ink : p.surfaceSecondary }}>
      {icon ? <Ionicons name={icon} size={13} color={on ? p.inkForeground : p.foreground} /> : null}
      <Text type="body-xs" weight="semibold" style={{ color: on ? p.inkForeground : p.foreground }}>{label}</Text>
    </Pressable>
  );

  if (step === "date") {
    const pickedHour = draft.deadline?.getHours();
    return (
      <Animated.View key="date" entering={FadeIn.duration(160)}>
        <View className="mb-2 flex-row items-center justify-between">
          <Pressable onPress={() => setStep("form")} accessibilityRole="button" accessibilityLabel="Back to task" hitSlop={8} className="h-10 flex-row items-center gap-2 active:opacity-60">
            <Ionicons name="arrow-back" size={20} color={p.foreground} />
            <Text type="body" weight="semibold" className="text-foreground">Due date</Text>
          </Pressable>
          {draft.deadline ? <Text type="body-xs" weight="semibold" className="text-muted">{describeDue(draft.deadline)}</Text> : null}
        </View>
        <MonthCalendar
          value={draft.deadline}
          minimumDate={new Date()}
          onChange={(day) => {
            const d = new Date(day);
            d.setHours(draft.deadline?.getHours() ?? 9, draft.deadline?.getMinutes() ?? 0, 0, 0);
            set({ deadline: d });
          }}
        />
        <Text type="body-xs" weight="semibold" className="mb-2 mt-3 text-muted">TIME</Text>
        <View className="flex-row flex-wrap gap-2">
          {TIMES.map((t) => chip(t.label, t.label, pickedHour === t.h, () => {
            const d = new Date(draft.deadline ?? at(1, 9));
            d.setHours(t.h, 0, 0, 0);
            set({ deadline: d });
          }))}
        </View>
        <Pressable onPress={() => setStep("form")} disabled={!draft.deadline} accessibilityRole="button" className="mt-4 h-11 items-center justify-center rounded-full active:opacity-80" style={{ backgroundColor: draft.deadline ? p.ink : p.surfaceTertiary }}>
          <Text type="body-sm" weight="semibold" style={{ color: draft.deadline ? p.inkForeground : p.muted }}>Done</Text>
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <Animated.View key="form" entering={FadeIn.duration(160)}>
      <View className="flex-row items-center justify-between">
        <Text type="body" weight="semibold" className="text-foreground">{editing ? "Edit task" : "New task"}</Text>
        {onDelete ? (
          <Pressable onPress={onDelete} accessibilityRole="button" accessibilityLabel="Delete task" hitSlop={8} className="h-9 w-9 items-center justify-center rounded-full active:bg-surface-secondary">
            <Ionicons name="trash-outline" size={18} color={p.danger} />
          </Pressable>
        ) : null}
      </View>
      <TextInput
        ref={titleRef}
        value={draft.title}
        onChangeText={(title) => set({ title })}
        placeholder="What needs doing?"
        placeholderTextColor={p.placeholder}
        maxLength={200}
        returnKeyType="done"
        accessibilityLabel="Task title"
        style={{ fontFamily: fonts.semibold, fontSize: 17, color: p.foreground, paddingVertical: 8 }}
      />
      <TextInput
        value={draft.description}
        onChangeText={(description) => set({ description })}
        placeholder="Add a note"
        placeholderTextColor={p.placeholder}
        multiline
        maxLength={1000}
        accessibilityLabel="Task note"
        style={{ fontFamily: fonts.regular, fontSize: 14, color: p.foreground, minHeight: 36, maxHeight: 96, paddingVertical: 4, textAlignVertical: "top" }}
      />

      <View className="mt-3 border-t pt-3" style={{ borderColor: p.border }}>
        <View className="mb-2 flex-row items-center justify-between">
          <Text type="body-xs" weight="semibold" className="text-muted">DUE</Text>
          {draft.deadline ? <Text type="body-xs" weight="semibold" className="text-foreground">{describeDue(draft.deadline)}</Text> : null}
        </View>
        <View className="flex-row flex-wrap gap-2">
          {quickDeadlines().map((q) => chip(q.key, q.label, quick === q.key, () => { setQuick(q.key); set({ deadline: q.date }); }))}
          {chip("custom", quick === "custom" && draft.deadline ? "Change date" : "Pick date", quick === "custom", () => { setQuick("custom"); setStep("date"); }, "calendar-outline")}
        </View>
      </View>

      <View className="mt-4 flex-row gap-2">
        <Pressable onPress={onCancel} accessibilityRole="button" className="h-11 flex-1 items-center justify-center rounded-full bg-surface-secondary active:opacity-70">
          <Text type="body-sm" weight="semibold" className="text-foreground">Cancel</Text>
        </Pressable>
        <Pressable onPress={() => onSave(draft)} disabled={!draft.title.trim()} accessibilityRole="button" className="h-11 flex-1 items-center justify-center rounded-full active:opacity-80" style={{ backgroundColor: draft.title.trim() ? p.ink : p.surfaceTertiary }}>
          <Text type="body-sm" weight="semibold" style={{ color: draft.title.trim() ? p.inkForeground : p.muted }}>{editing ? "Save" : "Add task"}</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

/* ── Screen ──────────────────────────────────────────────────────────── */

/**
 * Tasks: open and done lists sorted by due date. Tap a task to edit it, the
 * circle to tick it off, + to add one. Every change shows at once and syncs
 * in the background.
 */
export default function TasksScreen() {
  const p = usePalette();
  const tasks = useGet<TaskOut[]>("/staff/tasks", ["task.changed"]);
  const [filter, setFilter] = useState<"open" | "done">("open");
  const [sheet, setSheet] = useState<{ task: TaskOut | null } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const list = tasks.data ?? [];
  const shown = list
    .filter((t) => (filter === "open" ? !t.done : t.done))
    .sort((a, b) => (a.deadline ? new Date(a.deadline).getTime() : Infinity) - (b.deadline ? new Date(b.deadline).getTime() : Infinity));

  const save = async (d: Draft) => {
    const body = { title: d.title.trim(), description: d.description.trim() || null, deadline: d.deadline?.toISOString() ?? null };
    const editingTask = sheet?.task ?? null;
    setSheet(null);
    setError(null);
    if (editingTask) {
      const before = editingTask;
      tasks.mutate((l) => (l ?? []).map((x) => (x.id === before.id ? { ...x, ...body } : x)));
      try {
        const updated = await api.patch<TaskOut>(`/staff/tasks/${before.id}`, body, { idempotent: true });
        tasks.mutate((l) => (l ?? []).map((x) => (x.id === before.id ? updated : x)));
      } catch (e) {
        tasks.mutate((l) => (l ?? []).map((x) => (x.id === before.id ? before : x)));
        setError(e instanceof ApiError ? e.message : "Couldn't save the task.");
      }
      return;
    }
    const tempId = `temp-${Date.now()}`;
    setFilter("open");
    tasks.mutate((l) => [{ id: tempId, assignee_member_id: null, done: false, ...body }, ...(l ?? [])]);
    try {
      const created = await api.post<TaskOut>("/staff/tasks", body, { idempotent: true });
      tasks.mutate((l) => (l ?? []).map((x) => (x.id === tempId ? created : x)));
    } catch (e) {
      tasks.mutate((l) => (l ?? []).filter((x) => x.id !== tempId));
      setError(e instanceof ApiError ? e.message : "Couldn't add the task.");
    }
  };

  const toggle = async (t: TaskOut) => {
    setError(null);
    tasks.mutate((l) => (l ?? []).map((x) => (x.id === t.id ? { ...x, done: !t.done } : x)));
    try {
      if (t.done) await api.patch<TaskOut>(`/staff/tasks/${t.id}`, { done: false });
      else await api.post<TaskOut>(`/staff/tasks/${t.id}/complete`, undefined, { idempotent: true });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't update the task.");
      tasks.refetch();
    }
  };

  const remove = async (t: TaskOut) => {
    setSheet(null);
    tasks.mutate((l) => (l ?? []).filter((x) => x.id !== t.id));
    try {
      await api.del(`/staff/tasks/${t.id}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't delete the task.");
      tasks.refetch();
    }
  };

  const editing = sheet?.task ?? null;

  return (
    <AppScreen
      title="Tasks"
      onRefresh={tasks.refetch}
      fab={
        <Pressable onPress={() => setSheet({ task: null })} accessibilityRole="button" accessibilityLabel="New task" className="h-14 w-14 items-center justify-center rounded-full active:opacity-80" style={{ backgroundColor: p.ink, elevation: 8, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } }}>
          <Ionicons name="add" size={28} color={p.inkForeground} />
        </Pressable>
      }
    >
      {error ? <View className="mb-4"><Alert type="error" message={error} onDismiss={() => setError(null)} /></View> : null}

      {tasks.loading && !tasks.data ? (
        <DashboardSkeleton variant="list" />
      ) : tasks.error ? (
        <DashboardError message={tasks.error} onRetry={tasks.refetch} />
      ) : (
        <>
          <View className="mb-4 flex-row gap-2">
            {(["open", "done"] as const).map((f) => {
              const on = filter === f;
              const count = list.filter((t) => (f === "open" ? !t.done : t.done)).length;
              return (
                <Pressable key={f} onPress={() => setFilter(f)} accessibilityRole="tab" accessibilityState={{ selected: on }} className="h-8 flex-row items-center gap-1.5 rounded-full px-3.5" style={{ backgroundColor: on ? p.ink : p.surface, borderWidth: on ? 0 : 1, borderColor: p.border }}>
                  <Text type="body-xs" weight="semibold" style={{ color: on ? p.inkForeground : p.foreground }}>{f === "open" ? "To do" : "Done"}</Text>
                  <Text type="body-xs" style={{ color: on ? p.inkForeground : p.muted, opacity: on ? 0.7 : 1 }}>{count}</Text>
                </Pressable>
              );
            })}
          </View>

          {shown.length === 0 ? (
            <EmptyState
              icon="checkmark.circle"
              title={filter === "open" ? "Nothing to do" : "Nothing done yet"}
              message={filter === "open" ? "Tap + to add a task." : "Ticked-off tasks show up here."}
            />
          ) : (
            <View className="overflow-hidden rounded-2xl bg-surface" style={{ borderWidth: 1, borderColor: p.border }}>
              {shown.map((t, i) => (
                <View key={t.id} className={`flex-row items-start gap-3 px-4 py-3.5 ${i > 0 ? "border-t border-border" : ""}`}>
                  <Pressable onPress={() => toggle(t)} hitSlop={10} accessibilityRole="checkbox" accessibilityState={{ checked: t.done }} accessibilityLabel={t.title} className="mt-0.5">
                    <View className="h-[22px] w-[22px] items-center justify-center rounded-full" style={{ borderWidth: t.done ? 0 : 1.5, borderColor: p.separator, backgroundColor: t.done ? p.ink : "transparent" }}>
                      {t.done ? <Ionicons name="checkmark" size={14} color={p.inkForeground} /> : null}
                    </View>
                  </Pressable>
                  <Pressable onPress={() => setSheet({ task: t })} accessibilityRole="button" accessibilityHint="Edit task" className="min-w-0 flex-1 active:opacity-60">
                    <Text type="body-sm" weight="medium" className="text-foreground" style={t.done ? { textDecorationLine: "line-through", opacity: 0.5 } : undefined}>{t.title}</Text>
                    {t.description ? <Text type="body-xs" className="mt-0.5 text-muted" numberOfLines={2}>{t.description}</Text> : null}
                    {t.deadline ? <DueTag iso={t.deadline} done={t.done} /> : null}
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </>
      )}

      <FloatingSheet open={sheet !== null} onClose={() => setSheet(null)} label={editing ? "Edit task" : "New task"}>
        {sheet ? (
          <TaskForm
            key={editing?.id ?? "new"}
            editing={!!editing}
            initial={{ title: editing?.title ?? "", description: editing?.description ?? "", deadline: editing?.deadline ? new Date(editing.deadline) : null }}
            onSave={save}
            onDelete={editing ? () => remove(editing) : undefined}
            onCancel={() => setSheet(null)}
          />
        ) : null}
      </FloatingSheet>
    </AppScreen>
  );
}
