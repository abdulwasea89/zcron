import React from "react";
import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { router } from "expo-router";

import { AppScreen } from "@/components/app-screen";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { SectionCard } from "@/components/section-card";
import { SummaryCard } from "@/components/summary-card";
import { Panel, PanelRow, QuickActions, ToneIcon } from "@/components/surface";
import { Icon, type IconName } from "@/components/icon";
import { Badge } from "@/components/ui/badge";
import { PressableScale } from "@/components/motion";
import { useGet } from "@/hooks/use-api";
import { useOrgStore } from "@/stores/org-store";
import { firstName, money } from "@/lib/format";
import { elevation, radius, summaryPalette } from "@/lib/theme";
import { StatCard } from "@/components/stat-card";
import type {
  HeadlineMetrics,
  MemberDirectoryItem,
  OrganizationOut,
  ProfileOut,
  ReceiptReviewItem,
  SetupChecklist,
} from "@/types/api";

const CHECKLIST_ITEMS: { key: keyof SetupChecklist; label: string }[] = [
  { key: "gym_registered", label: "Gym registered" },
  { key: "saas_active", label: "SaaS plan active" },
  { key: "stripe_connected", label: "Connect Stripe" },
  { key: "plan_published", label: "Publish a membership plan" },
  { key: "enrollment_configured", label: "Configure enrollment mode" },
  { key: "staff_invited", label: "Invite staff" },
  { key: "office_configured", label: "Set office statuses & leave" },
];

/**
 * Owner/manager home. Order follows what an owner needs first:
 * 1. Today's revenue and activity (the focal summary).
 * 2. What needs a decision — approvals and receipts, each a tappable count.
 * 3. The two queues themselves, previewed.
 * Setup progress leads instead while member signup is still blocked, because
 * nothing else on this screen matters until it's done.
 */
export default function Screen_dashboard() {
  const activeOrg = useOrgStore((s) => s.activeOrg);

  const realtime = ["payment.recorded", "plan.changed", "membership.changed", "task.changed", "gym_status.changed", "receipt.processed", "class.changed"];

  const profile = useGet<ProfileOut>("/auth/me/profile", realtime);
  const org = useGet<OrganizationOut>("/organizations/me", realtime);
  const headline = useGet<HeadlineMetrics>("/analytics/headline", realtime);
  const checklist = useGet<SetupChecklist>("/organizations/me/checklist", realtime);
  const approvals = useGet<MemberDirectoryItem[]>("/members/approval-queue", ["membership.changed"]);
  const receipts = useGet<ReceiptReviewItem[]>("/receipts/review-queue", ["receipt.processed"]);

  const loading = profile.loading || headline.loading || checklist.loading;
  const error = profile.error ?? headline.error ?? checklist.error;

  const currency = org.data?.currency || "USD";
  const orgName = org.data?.name || activeOrg?.name || "";
  const metrics = headline.data;
  const checklistData = checklist.data;
  const approvalPreview = (approvals.data ?? []).slice(0, 3);
  const receiptPreview = (receipts.data ?? []).slice(0, 3);

  const doneCount = checklistData ? CHECKLIST_ITEMS.filter((item) => checklistData[item.key]).length : 0;
  const checklistComplete = checklistData ? doneCount === CHECKLIST_ITEMS.length : true;
  const setupBlocking = Boolean(checklistData && !checklistData.member_signup_unblocked);

  const refresh = () => {
    profile.refetch();
    org.refetch();
    headline.refetch();
    checklist.refetch();
    approvals.refetch();
    receipts.refetch();
  };

  const setupCard = checklistData && !checklistComplete ? (
    <SetupProgressCard doneCount={doneCount} total={CHECKLIST_ITEMS.length} data={checklistData} blocking={setupBlocking} />
  ) : null;

  return (
    <AppScreen
      title={firstName(profile.data?.full_name, "Welcome back")}
      subtitle={orgName || activeOrg?.org_code || "Your gym"}
      onRefresh={refresh}
      headerVariant="dashboard"
    >
      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <DashboardError message={error} onRetry={refresh} />
      ) : (
        <View>
          {setupBlocking ? setupCard : null}

          {metrics ? (
            <View className="mb-7">
              <SummaryCard
                label="Revenue today"
                title={money(metrics.today_revenue, currency)}
                trailing={
                  <View className="h-9 w-9 items-center justify-center rounded-full" style={{ backgroundColor: summaryPalette.control }}>
                    <Icon name="banknote" android="payments" size={17} color={summaryPalette.accent} />
                  </View>
                }
              >
                <View className="flex-row gap-2">
                  <HeroChip value={metrics.today_check_ins} label="check-ins" />
                  <HeroChip value={metrics.active_members} label="active members" />
                </View>
                <PressableScale accessibilityRole="button" accessibilityLabel="Explore revenue" onPress={() => router.navigate("/gym-settings/revenue")} style={{ marginTop: 18, alignSelf: "flex-start" }}>
                  <View className="min-h-11 flex-row items-center gap-2 rounded-full bg-white pl-4 pr-1.5">
                    <Text type="body-sm" weight="semibold" style={{ color: "#0f1412" }}>Explore revenue</Text>
                    <View className="h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: "#0f1412" }}>
                      <Icon name="arrow.up.right" android="north_east" size={14} color="#ffffff" weight="semibold" />
                    </View>
                  </View>
                </PressableScale>
              </SummaryCard>
            </View>
          ) : null}

          {metrics ? (
            <SectionCard title="Needs your decision">
              <View className="flex-row gap-3">
                <AttentionTile label="Signups" count={metrics.pending_approvals} detail="waiting for approval" icon="person.badge.plus" android="person_add" onPress={() => router.navigate("/approvals")} />
                <AttentionTile label="Receipts" count={metrics.pending_receipts} detail="to review" icon="doc.text" android="receipt_long" onPress={() => router.navigate("/receipts-review")} />
              </View>
            </SectionCard>
          ) : null}

          <SectionCard title="Quick actions">
            <QuickActions actions={[
              { label: "Check in", hint: "Log a member visit", icon: "person.crop.circle.badge.checkmark", android: "how_to_reg", tone: "accent", onPress: () => router.push("/check-in") },
              { label: "Members", hint: "Search and view", icon: "person.3", android: "group", onPress: () => router.push("/members") },
              { label: "Announcement", hint: "Message members", icon: "megaphone", android: "campaign", onPress: () => router.push("/announce") },
              { label: "Gym status", hint: "Open, closed, half day", icon: "building.2", android: "storefront", onPress: () => router.navigate("/gym-status") },
            ]} />
          </SectionCard>

          {!setupBlocking ? setupCard : null}

          <SectionCard title="Approval queue" action={<SeeAll onPress={() => router.navigate("/approvals")} />}>
            {approvalPreview.length === 0 ? (
              <Panel padded>
                <Text type="body" weight="semibold" className="text-foreground">Nothing pending</Text>
                <Text type="body-sm" className="mt-1 text-muted">No signups are waiting for approval.</Text>
              </Panel>
            ) : (
              <Panel>
                {approvalPreview.map((m, i) => (
                  <PanelRow
                    key={m.member_id}
                    first={i === 0}
                    icon="person"
                    android="person"
                    title={m.display_name || m.full_name || m.email}
                    subtitle={m.email}
                    trailing={<Badge tone="info" label="Pending" />}
                    onPress={() => router.navigate("/approvals")}
                  />
                ))}
              </Panel>
            )}
          </SectionCard>

          {receiptPreview.length > 0 ? (
            <SectionCard title="Receipts to review" action={<SeeAll onPress={() => router.navigate("/receipts-review")} />}>
              <Panel>
                {receiptPreview.map((r, i) => {
                  const flagged = r.is_duplicate || (r.flags?.length ?? 0) > 0 || (r.confidence_score ?? 0) < 70;
                  return (
                    <PanelRow
                      key={r.id}
                      first={i === 0}
                      icon="doc.text"
                      android="receipt_long"
                      tone={flagged ? "danger" : "neutral"}
                      title={r.extracted_payer || r.extracted_payee || `Receipt ${i + 1}`}
                      subtitle={`${r.extracted_amount != null ? money(r.extracted_amount, currency) : "Amount unknown"}${r.confidence_score != null ? ` · ${Math.round(r.confidence_score)}% AI confidence` : ""}`}
                      trailing={<Badge tone={flagged ? "danger" : "warning"} label={r.is_duplicate ? "Duplicate" : flagged ? "Flagged" : "Review"} />}
                      onPress={() => router.navigate("/receipts-review")}
                    />
                  );
                })}
              </Panel>
            </SectionCard>
          ) : null}
        </View>
      )}
    </AppScreen>
  );
}

function SeeAll({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" className="min-h-11 justify-center active:opacity-60">
      <Text type="body-sm" weight="semibold" className="text-accent">See all</Text>
    </Pressable>
  );
}

/** Count + label inside the hero card. */
function HeroChip({ value, label }: { value: number; label: string }) {
  return (
    <View className="flex-row items-baseline gap-1.5 rounded-full px-3 py-1.5" style={{ backgroundColor: summaryPalette.control }}>
      <Text type="body-sm" weight="bold" className="tabular-nums" style={{ color: summaryPalette.foreground }}>{value}</Text>
      <Text type="body-xs" style={{ color: summaryPalette.muted }}>{label}</Text>
    </View>
  );
}

/** A pending count you can act on: peach while something waits, mint when clear. */
function AttentionTile({ label, count, detail, onPress, icon, android }: { label: string; count: number; detail: string; onPress: () => void; icon: IconName; android: string }) {
  const clear = count === 0;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${count} ${label.toLowerCase()} ${detail}`}
      scale={0.97}
      style={{ flex: 1 }}
    >
      <StatCard label={label} value={count} icon={clear ? "checkmark" : icon} android={clear ? "check" : android} pastel={clear ? "mint" : "peach"} hint={clear ? "All clear" : detail} />
    </PressableScale>
  );
}

/**
 * Setup checklist: the count is the headline, a thin rail shows progress, and
 * only the next three remaining steps are listed. Icons are uniform — the
 * step text carries the meaning, not a per-row color.
 */
function SetupProgressCard({ doneCount, total, data, blocking }: { doneCount: number; total: number; data: SetupChecklist; blocking: boolean }) {
  const remaining = CHECKLIST_ITEMS.filter((item) => !data[item.key]);
  const pct = Math.round((doneCount / total) * 100);

  return (
    <View className="mb-7 bg-surface p-5" style={[{ borderRadius: radius.lg, borderCurve: "continuous" }, elevation.card]}>
      <View className="flex-row items-start gap-3">
        <ToneIcon icon="checklist" android="task_alt" tone={blocking ? "warning" : "accent"} size={40} />
        <View className="min-w-0 flex-1">
          <Text type="body" weight="semibold" className="text-foreground">Finish setting up</Text>
          <Text type="body-sm" className="mt-0.5 text-muted">
            {blocking ? "Members can’t sign up until these are done." : "Optional steps that round out your club."}
          </Text>
        </View>
        <Text type="body-sm" weight="semibold" className="tabular-nums text-foreground">{doneCount}/{total}</Text>
      </View>

      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: doneCount }} className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-tertiary">
        <View className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </View>

      <View className="mt-4 gap-2.5">
        {remaining.slice(0, 3).map((item) => (
          <View key={item.key} className="flex-row items-center gap-2.5">
            <View className="h-4 w-4 rounded-full border-[1.5px] border-separator" />
            <Text type="body-sm" className="flex-1 text-foreground">{item.label}</Text>
          </View>
        ))}
        {remaining.length > 3 ? <Text type="body-xs" className="text-muted">+{remaining.length - 3} more</Text> : null}
      </View>
    </View>
  );
}
