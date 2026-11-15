import React, { useState } from "react";
import { Pressable, View, useColorScheme } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Dialog } from "heroui-native";

import { AppScreen } from "@/components/app-screen";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { Field, FieldGroup, OptionRow } from "@/components/auth/field-group";
import { Text } from "@/components/ui/text";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { humanize } from "@/components/status-chip";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { api, ApiError } from "@/lib/api";
import { getTone } from "@/lib/theme";
import type { OrganizationOut } from "@/types/api";

const ENROLLMENT_OPTIONS = [
  { value: "open", label: "Open", description: "Anyone with the code can join" },
  { value: "approved", label: "Approved", description: "Admins approve each signup" },
  { value: "invite_only", label: "Invite only", description: "Members join via email invite" },
] as const;

/**
 * Owner gym settings: gym name, enrollment mode, join code and Stripe. The
 * rest of the gym's configuration (plans, payroll, security policy) is on the
 * web portal by design.
 */
export default function GymSettingsScreen() {
  const p = usePalette();
  const accent = getTone(useColorScheme() === "dark", "accent");
  const org = useGet<OrganizationOut>("/organizations/me", ["gym_status.changed"]);

  const [gymName, setGymName] = useState("");
  const [prevOrg, setPrevOrg] = useState<OrganizationOut | null | undefined>(org.data);
  if (org.data !== prevOrg) {
    setPrevOrg(org.data);
    setGymName(org.data?.name ?? "");
  }
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [savingEnrollment, setSavingEnrollment] = useState(false);

  const current = org.data?.enrollment_mode ?? "open";

  const saveGymName = async () => {
    const trimmed = gymName.trim();
    if (trimmed === org.data?.name) return;
    if (!trimmed) return setNameError("Gym name is required.");
    setNameError(null);
    setSavingName(true);
    try {
      await api.patch("/organizations/me/name", { name: trimmed });
      org.refetch();
    } catch (e) {
      setNameError(e instanceof ApiError ? e.message : "Could not update the gym name.");
    } finally {
      setSavingName(false);
    }
  };

  const applyEnrollment = async () => {
    const mode = pending ?? current;
    if (mode === current) return setEnrollOpen(false);
    setEnrollError(null);
    setSavingEnrollment(true);
    try {
      await api.patch("/organizations/me/enrollment", { enrollment_mode: mode });
      org.refetch();
      setEnrollOpen(false);
    } catch (e) {
      setEnrollError(e instanceof ApiError ? e.message : "Could not update enrollment.");
    } finally {
      setSavingEnrollment(false);
    }
  };

  return (
    <AppScreen title="Gym settings" showBackButton showNotifications={false}>
      {org.loading && !org.data ? (
        <DashboardSkeleton />
      ) : org.error || !org.data ? (
        <DashboardError message={org.error ?? "Couldn't load your gym."} onRetry={org.refetch} />
      ) : (
        <View>
          <View className="mb-6">
            <FieldGroup title="Your gym">
              <Field
                label="Gym name"
                placeholder="Your gym's name"
                value={gymName}
                onChangeText={(t) => { setGymName(t); setNameError(null); }}
                autoCapitalize="words"
                autoComplete="organization"
                error={nameError ?? undefined}
                trailing={
                  gymName.trim() !== (org.data.name ?? "") ? (
                    <Pressable onPress={saveGymName} disabled={savingName} hitSlop={10} accessibilityRole="button" accessibilityLabel="Save gym name" className="active:opacity-50">
                      <View className="h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: accent.fill }}>
                        <Ionicons name="checkmark" size={15} color={accent.ink} />
                      </View>
                    </Pressable>
                  ) : undefined
                }
              />
              <OptionRow label="Enrollment" value={humanize(current)} onPress={() => { setPending(current); setEnrollError(null); setEnrollOpen(true); }} />
              <OptionRow label="Join code" value={org.data.org_code} onPress={() => router.navigate("/gym-settings/rotate-code")} />
              <OptionRow label="Stripe payments" value={humanize(org.data.stripe_connect_status ?? "none")} onPress={() => router.navigate("/gym-settings/stripe")} />
              <OptionRow label="Revenue" value="Breakdown" onPress={() => router.navigate("/gym-settings/revenue")} />
            </FieldGroup>
          </View>
          <Text type="body-xs" className="px-1 text-muted">Plans, payroll, refunds and security policies are managed on the web portal.</Text>
        </View>
      )}

      <Dialog isOpen={enrollOpen} onOpenChange={setEnrollOpen}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content className="rounded-2xl bg-surface p-6">
            <Dialog.Close variant="ghost" />
            <View className="gap-4">
              <View className="gap-1">
                <Dialog.Title>Enrollment mode</Dialog.Title>
                <Dialog.Description>Choose how new members can join your gym.</Dialog.Description>
              </View>
              <View className="overflow-hidden rounded-xl bg-surface-secondary">
                {ENROLLMENT_OPTIONS.map((opt, i) => {
                  const selected = opt.value === (pending ?? current);
                  return (
                    <Pressable key={opt.value} onPress={() => setPending(opt.value)} accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={`${opt.label}: ${opt.description}`} className={`flex-row items-center px-4 py-3 active:opacity-60 ${i > 0 ? "border-t border-border" : ""}`}>
                      <View className="flex-1 pr-3">
                        <Text type="body-sm" weight="semibold" className="text-foreground">{opt.label}</Text>
                        <Text type="body-xs" className="mt-0.5 text-muted">{opt.description}</Text>
                      </View>
                      <Ionicons name={selected ? "radio-button-on" : "radio-button-off"} size={20} color={selected ? p.accent : p.separator} />
                    </Pressable>
                  );
                })}
              </View>
              {enrollError ? <Alert type="error" message={enrollError} onDismiss={() => setEnrollError(null)} /> : null}
              <Button onPress={applyEnrollment} loading={savingEnrollment} disabled={savingEnrollment || (pending ?? current) === current}>Done</Button>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </AppScreen>
  );
}
