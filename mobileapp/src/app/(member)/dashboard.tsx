import React from "react";
import { Pressable, ScrollView, Share, View, useColorScheme } from "react-native";
import { Text } from "@/components/ui/text";
import { router } from "expo-router";

import { AppScreen } from "@/components/app-screen";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { SummaryCard } from "@/components/summary-card";
import { SectionCard } from "@/components/section-card";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { PressableScale, Stagger } from "@/components/motion";
import { ClassCard } from "@/components/class-card";
import { Panel, PanelRow, QuickActions, ToneIcon } from "@/components/surface";
import { useGet } from "@/hooks/use-api";
import { useOrgStore } from "@/stores/org-store";
import { getIndustry } from "@/lib/industries";
import { elevation, getPalette, getTone, radius, space, summaryPalette } from "@/lib/theme";
import { Code, Eyebrow, TitleCompact } from "@/components/ui/typography";
import { formatDay, firstName, money } from "@/lib/format";
import type {
  ClassSessionOut,
  InvoiceOut,
  MeResponse,
  OrganizationOut,
  ProfileOut,
} from "@/types/api";

type MemberStatus = string;

type MemberReferralOverview = {
  enabled: boolean;
  code: string | null;
  organization_code: string;
  reward_description: string;
  referrals: { id: string; referred_name: string | null; status: string }[];
  earned_rewards: { id: string; description: string; status: string }[];
};

const STATUS_BANNER: Partial<
  Record<MemberStatus, { tone: "accent" | "success" | "warning" | "danger" | "neutral"; title: string; message: string }>
> = {
  active: { tone: "success", title: "Membership active", message: "You’re all set — see you at the gym." },
  grace: { tone: "warning", title: "Payment due", message: "Your membership is in its grace period. Renew now to keep your spot." },
  pending_payment: { tone: "accent", title: "Complete your payment", message: "Finish payment to activate your membership." },
  pending_approval: { tone: "neutral", title: "Membership under review", message: "The gym will notify you once it’s approved." },
  expired: { tone: "danger", title: "Membership expired", message: "Your access is paused. Renew to continue training." },
  frozen: { tone: "warning", title: "Membership frozen", message: "Your membership is temporarily frozen." },
  cancelled: { tone: "neutral", title: "Membership cancelled", message: "Your membership is no longer active." },
  banned: { tone: "danger", title: "Access blocked", message: "Please contact the gym for support." },
};

const INVOICE_TONE: Record<string, "success" | "warning" | "danger" | "info" | "neutral"> = {
  paid: "success",
  partial: "warning",
  sent: "info",
  draft: "neutral",
  overdue: "danger",
  void: "neutral",
};

const CARD_W = 200;

function upcoming(sessions: ClassSessionOut[]): ClassSessionOut[] {
  const now = Date.now();
  return sessions
    .filter((s) => !s.cancelled && new Date(s.starts_at).getTime() >= now)
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())
    .slice(0, 3);
}

export default function Screen_dashboard() {
  const activeOrg = useOrgStore((s) => s.activeOrg);
  const isOffice = getIndustry(activeOrg?.industry).key === "office";

  const realtime = ["membership.changed", "payment.recorded", "plan.changed", "class.changed", "gym_status.changed"];

  const me = useGet<MeResponse>("/auth/me", realtime);
  const profile = useGet<ProfileOut>("/auth/me/profile", realtime);
  const org = useGet<OrganizationOut>("/organizations/me", realtime);
  // A seat-holder's company is billed on invoices, not via a personal card, so
  // the office home reads the company's open invoices and skips the gym class
  // schedule entirely.
  const classes = useGet<ClassSessionOut[]>(isOffice ? null : "/classes", ["class.changed"]);
  const bills = useGet<InvoiceOut[]>(isOffice ? "/invoices/my-company" : null, ["payment.recorded", "invoice.sent"]);
  const referrals = useGet<MemberReferralOverview>("/referrals/me");

  const loading = me.loading || profile.loading || org.loading || classes.loading || bills.loading;
  const error = me.error ?? profile.error ?? org.error ?? classes.error ?? bills.error;

  const orgName = org.data?.name ?? activeOrg?.name ?? "";
  const status = me.data?.member_status ?? null;
  const banner = status ? STATUS_BANNER[status] : null;

  const sessions = upcoming(classes.data ?? []);
  const greetingName = firstName(profile.data?.full_name, "Welcome back");

  const refresh = () => {
    me.refetch();
    profile.refetch();
    org.refetch();
    classes.refetch();
    bills.refetch();
  };

  const goTo = (path: "/classes" | "/payments" | "/space") => () => router.navigate(path);

  const invoices = isOffice ? (bills.data ?? []) : [];

  return (
    <AppScreen
      title={greetingName}
      subtitle={orgName || activeOrg?.org_code || "Your gym"}
      onRefresh={refresh}
      headerVariant="dashboard"
    >
      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <DashboardError message={error} onRetry={refresh} />
      ) : isOffice ? (
        <>
          <Stagger gap={80}>
            <View className="mb-8">
              <SeatBanner orgName={orgName} status={status} />
            </View>

            <SectionCard title="Your shortcuts">
              <QuickActions actions={[
                { label: "Book a desk or room", icon: "calendar", android: "event", onPress: goTo("/space") },
              ]} />
            </SectionCard>

            <SectionCard
              title="Your company’s bills"
              action={invoices.length > 0 ? <Badge tone="warning" label={`${invoices.length} open`} /> : undefined}
            >
              {invoices.length === 0 ? (
                <Panel padded>
                  <Text type="body-sm" color="muted" className="text-center">
                    No open invoices — your company is all settled.
                  </Text>
                </Panel>
              ) : (
                <Panel>
                  {invoices.map((inv, i) => (
                    <View
                      key={inv.id}
                      className={`px-4 py-3.5 ${i > 0 ? "border-t border-border" : ""}`}
                    >
                      <View className="flex-row items-center justify-between gap-2">
                        <Text type="body" weight="medium" className="flex-1 text-foreground" numberOfLines={1}>
                          {inv.invoice_number}
                        </Text>
                        <Badge tone={INVOICE_TONE[inv.status] ?? "neutral"} label={inv.status.replace(/_/g, " ")} />
                      </View>
                      <Text type="body-sm" color="muted" className="mt-0.5">
                        {inv.company_name ?? "Your company"} · due {formatDay(inv.due_date)}
                      </Text>
                      <Text type="body" weight="semibold" className="mt-1 text-foreground">
                        {money(inv.total - inv.paid_amount, inv.currency)} due
                      </Text>
                    </View>
                  ))}
                </Panel>
              )}
            </SectionCard>
          </Stagger>
        </>
      ) : (
        <>
          <Stagger gap={80}>
            <View className="mb-8">
              <MembershipBanner status={status} banner={banner} />
            </View>

            <SectionCard title="Coming up" action={<Pressable onPress={goTo("/classes")} hitSlop={8} accessibilityRole="button" className="min-h-9 justify-center rounded-full bg-surface px-3.5 active:opacity-60"><Text type="body-xs" weight="semibold" className="text-foreground">See all</Text></Pressable>}>
              {sessions.length === 0 ? (
                <EmptyState
                  title="No classes coming up"
                  message="Browse the schedule and book your next session."
                  action={<Button variant="secondary" onPress={goTo("/classes")}>Browse classes</Button>}
                />
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  decelerationRate="fast"
                  snapToInterval={CARD_W + 12}
                  style={{ marginHorizontal: -space.gutter }}
                  contentContainerStyle={{ paddingHorizontal: space.gutter, gap: 12 }}
                >
                  {sessions.map((s) => (
                    <ClassCard key={s.id} session={s} showDay width={CARD_W} onPress={goTo("/classes")} />
                  ))}
                </ScrollView>
              )}
            </SectionCard>

            <SectionCard title="Manage membership">
              <QuickActions actions={[
                { label: "Change plan", hint: "Switch or cancel", icon: "arrow.left.arrow.right", android: "swap_horiz", onPress: () => router.navigate("/membership-change") },
                { label: status === "frozen" ? "Pause request" : "Pause membership", hint: status === "frozen" ? "View status" : "Travel or injury", icon: "pause.circle.fill", android: "pause", onPress: () => router.navigate("/membership-pause") },
              ]} />
            </SectionCard>

            <SectionCard title="Your first 90 days">
              <Panel>
                <PanelRow
                  first
                  icon="flag.fill"
                  android="flag"
                  tone="success"
                  title="Build your routine"
                  subtitle="See your milestones and next steps."
                  onPress={() => router.navigate("/onboarding" as never)}
                />
              </Panel>
            </SectionCard>

            {referrals.data?.enabled && referrals.data.code ? (
              <SectionCard title="Invite a friend">
                <Panel padded>
                 <View className="gap-3">
                  <View className="flex-row items-center gap-3">
                    <ToneIcon icon="gift.fill" android="share" tone="accent" size={38} />
                    <Text type="body" weight="semibold" className="flex-1 text-foreground">Give a friend a reason to join</Text>
                  </View>
                  <Text type="body-sm" color="muted">
                    Share both codes. When your friend joins and pays, you both earn {referrals.data.reward_description}.
                  </Text>
                  <View className="items-center border border-dashed border-separator bg-surface-secondary px-3 py-4" style={{ borderRadius: radius.md }}>
                    <Eyebrow>Your referral code</Eyebrow>
                    <Code className="mt-1">{referrals.data.code}</Code>
                  </View>
                  <Button onPress={() => void Share.share({
                    message: `Join ${orgName || "my gym"}! Organization code: ${referrals.data?.organization_code}. Referral code: ${referrals.data?.code}.`,
                  })}>Share invite</Button>
                  <Text type="body-xs" color="muted">
                    {referrals.data.referrals.filter((item) => item.status === "qualified").length} friend{referrals.data.referrals.filter((item) => item.status === "qualified").length === 1 ? "" : "s"} joined · {referrals.data.earned_rewards.filter((reward) => reward.status === "fulfilled").length} reward{referrals.data.earned_rewards.filter((reward) => reward.status === "fulfilled").length === 1 ? "" : "s"} delivered
                  </Text>
                 </View>
                </Panel>
              </SectionCard>
            ) : null}


          </Stagger>
        </>
      )}
    </AppScreen>
  );
}

/**
 * Office seat-holder hero. Their company is billed, so there is no personal
 * payment lane — the message points at the Space booking tab instead.
 */
function SeatBanner({ orgName, status }: { orgName: string; status: MemberStatus | null }) {
  const active = status === "active";
  const tone = active ? "success" : status === "frozen" ? "warning" : "danger";
  const tileClass = {
    success: "bg-success text-success-foreground",
    warning: "bg-warning text-warning-foreground",
    danger: "bg-danger text-danger-foreground",
  }[tone];

  return (
    <View className="overflow-hidden bg-surface" style={[{ borderRadius: radius.lg, borderCurve: "continuous" }, elevation.card]}>
      <View className="flex-row items-start gap-3 p-4">
        <View className={`h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tileClass}`}>
          <Icon
            name={active ? "checkmark.circle.fill" : "exclamationmark.triangle.fill"}
            android={active ? "check_circle" : "warning"}
            size={22}
            color="currentColor"
          />
        </View>
        <View className="flex-1 pt-0.5">
          <View className="flex-row items-center justify-between gap-2">
            <Text type="body" weight="semibold" className="text-foreground">
              {active ? "Your seat is active" : `Seat ${(status ?? "").replace(/_/g, " ")}`}
            </Text>
            <Badge tone={active ? "success" : status === "frozen" ? "warning" : "danger"} label={active ? "active" : (status ?? "").replace(/_/g, " ")} />
          </View>
          <Text type="body-sm" color="muted" className="mt-1">
            {active
              ? orgName
                ? `${orgName} — book a desk or room on the Space tab.`
                : "Book a desk or room on the Space tab."
              : "Please contact your space manager."}
          </Text>
        </View>
      </View>
    </View>
  );
}

function MembershipBanner({
  status,
  banner,
}: {
  status: MemberStatus | null;
  banner: (typeof STATUS_BANNER)[MemberStatus] | undefined | null;
}) {
  const isDark = useColorScheme() === "dark";
  if (!status) return null;

  const tone = banner?.tone ?? "neutral";
  const badgeTone: "success" | "warning" | "danger" | "info" | "neutral" =
    tone === "accent" ? "info" : tone;
  const t = getTone(isDark, tone);
  const isActive = status === "active";
  const needsAction = ["grace", "expired", "pending_payment"].includes(status);
  const icon =
    tone === "success" ? "checkmark.seal.fill"
      : tone === "warning" ? "exclamationmark.triangle.fill"
        : tone === "danger" ? "exclamationmark.octagon.fill"
          : "clock.fill";
  const android =
    tone === "success" ? "check_circle" : tone === "warning" ? "warning" : tone === "danger" ? "dangerous" : "schedule";

  if (isActive) {
    return (
      <SummaryCard label="Your membership" title="Active" description={banner?.message} trailing={<Badge tone="success" dot label="Member" />}>
<View className="flex-row flex-wrap gap-2">
                  <PressableScale accessibilityRole="button" accessibilityLabel="Book a class" onPress={() => router.navigate("/classes")} style={{ alignSelf: "flex-start" }}>
          <View className="min-h-11 flex-row items-center gap-2 rounded-full bg-white pl-4 pr-1.5">
            <Text type="body-sm" weight="semibold" style={{ color: "#0f1412" }}>Book a class</Text>
            <View className="h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: "#0f1412" }}>
              <Icon name="arrow.up.right" android="north_east" size={14} color="#ffffff" weight="semibold" />
            </View>
          </View>
        </PressableScale>
          <PressableScale accessibilityRole="button" accessibilityLabel="My pass" onPress={() => router.push("/pass")}>
            <View className="min-h-11 flex-row items-center gap-2 rounded-full px-4" style={{ backgroundColor: summaryPalette.control }}>
              <Icon name="qrcode" android="qr_code" size={15} color="#ffffff" />
              <Text type="body-sm" weight="semibold" style={{ color: "#ffffff" }}>My pass</Text>
            </View>
          </PressableScale>
        </View>
      </SummaryCard>
    );
  }

  return (
    <View
      accessibilityRole={needsAction ? "alert" : undefined}
      className="overflow-hidden"
      style={[{ borderRadius: radius.xl, borderCurve: "continuous", backgroundColor: needsAction ? t.fill : getPalette(isDark).surface }, needsAction ? null : elevation.card]}
    >
      <View className="p-6">
        <View className="flex-row items-center justify-between">
          <ToneIcon icon={icon} android={android} tone={tone} size={44} />
          <Badge tone={badgeTone} label={status.replace(/_/g, " ")} />
        </View>
        <TitleCompact className="mt-5 text-foreground">{banner?.title ?? "Membership"}</TitleCompact>
        <Text type="body-sm" color="muted" className="mt-1">
          {banner?.message}
        </Text>
        {needsAction ? (
          <View className="mt-6 flex-row flex-wrap gap-2">
            <View className="grow basis-[150px]">
              <Button onPress={() => router.navigate("/(member)/renew")}>Pay now</Button>
            </View>
            <View className="grow basis-[150px]">
              <Button variant="secondary" onPress={() => router.navigate("/(member)/upload-receipt")}>
                Upload receipt
              </Button>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}
