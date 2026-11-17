import React, { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "@/components/ui/text";
import { AppScreen } from "@/components/app-screen";
import { FloatingSheet } from "@/components/floating-sheet";
import { PreviewStripeSheet, stripeDemoEnabled } from "@/components/preview-stripe-sheet";
import { Alert, Badge, Button } from "@/components/ui";
import { usePalette } from "@/hooks/use-palette";
import { fonts } from "@/lib/theme";
import { useGet } from "@/hooks/use-api";
import { api, ApiError } from "@/lib/api";
import { useStripe } from "@stripe/stripe-react-native";

type PlanOption = { id: string; name: string; price: number; currency: string; billing_type: string };
type ChangeRequest = {
  id: string; request_type: string; target_plan_id: string | null; reason: string;
  status: string; save_offer: string | null; created_at: string; reviewed_at: string | null;
  decision_note: string | null; amount_due: number; effective_at: string | null;
  offer_type: string | null; offer_plan_id: string | null; offer_discount_percent: number | null;
};
type ChangeOptions = { current_plan: { id: string; name: string; price: number; currency: string } | null; plans: PlanOption[] };

/**
 * Membership plan: your current plan, anything waiting on you or the gym,
 * the plans you can move to (each confirmed in a small sheet with a reason),
 * past requests, and a quiet cancel at the bottom.
 */
export default function MembershipChangeScreen() {
  const p = usePalette();
  const [cancelOpen, setCancelOpen] = useState(false);
  const options = useGet<ChangeOptions>("/memberships/me/change-options", ["plan.changed", "membership.changed"]);
  const requests = useGet<ChangeRequest[]>("/memberships/me/change-requests", ["membership.changed"]);
  const [selectedPlan, setSelectedPlan] = useState<PlanOption | null>(null);
  const [reason, setReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const pending = requests.data?.some((item) => item.status === "pending" || item.status === "offered");

  const submit = async (requestType: string, targetPlanId: string | null, requestReason: string) => {
    setBusy(true); setError(null); setNotice(null);
    try {
      await api.post("/memberships/me/change-requests", {
        request_type: requestType, target_plan_id: targetPlanId, reason: requestReason.trim(),
      });
      setSelectedPlan(null); setReason(""); setCancelReason("");
      setNotice("Request sent. Your current membership remains in place while the gym reviews it.");
      requests.refetch();
    } catch (e) {
      setError(e instanceof ApiError || e instanceof Error ? e.message : "Could not send the request.");
    } finally { setBusy(false); }
  };

  const respond = async (request: ChangeRequest, accept: boolean) => {
    setBusy(true); setError(null); setNotice(null);
    try {
      await api.post(`/memberships/me/change-requests/${request.id}/offer-response?accept=${accept}`);
      setNotice(accept ? "Pause accepted. Your membership is now paused." : "Pause declined. Your cancellation is complete.");
      requests.refetch(); options.refetch();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not respond to the offer.");
    } finally { setBusy(false); }
  };

  const payUpgrade = async (request: ChangeRequest) => {
    if (stripeDemoEnabled) { setError(null); setNotice(null); setPreviewOpen(true); return; }
    setBusy(true); setError(null); setNotice(null);
    try {
      const checkout = await api.post<{ payment_required: boolean; payment_id: string | null;
        payment_intent_id: string | null; client_secret: string | null; amount: number; currency: string }>(
        `/memberships/me/change-requests/${request.id}/payment-intent`,
      );
      if (checkout.payment_required) {
        if (!checkout.client_secret || !checkout.payment_intent_id) throw new Error("The Stripe payment could not be started.");
        const initialized = await initPaymentSheet({
          paymentIntentClientSecret: checkout.client_secret,
          merchantDisplayName: "Acron membership",
        });
        if (initialized.error) throw new Error(initialized.error.message);
        const presented = await presentPaymentSheet();
        if (presented.error) throw new Error(presented.error.message);
        await api.post(`/memberships/me/change-requests/${request.id}/confirm-payment`, {
          payment_intent_id: checkout.payment_intent_id,
        });
      }
      setNotice("Payment confirmed. Your new plan is active.");
      await Promise.all([requests.refetch(), options.refetch()]);
    } catch (e) {
      setError(e instanceof ApiError || e instanceof Error ? e.message : "Could not complete the upgrade payment.");
    } finally { setBusy(false); }
  };

  const currency = options.data?.current_plan?.currency ?? "USD";
  const money = (amount: number, code: string) => `${new Intl.NumberFormat(undefined, { style: "currency", currency: code }).format(amount)}`;
  const current = options.data?.current_plan ?? null;
  const kindOf = (plan: PlanOption) => (plan.price > (current?.price ?? 0) ? "Upgrade" : plan.price < (current?.price ?? 0) ? "Downgrade" : "Switch");
  const open = (requests.data ?? []).filter((r) => ["pending", "offered", "payment_pending"].includes(r.status));
  const past = (requests.data ?? []).filter((r) => !["pending", "offered", "payment_pending"].includes(r.status));
  const label = (t: string) => t.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

  const chips = (options: string[], value: string, set: (v: string) => void) => (
    <View className="mb-2 flex-row flex-wrap gap-2">
      {options.map((o) => (
        <Pressable key={o} onPress={() => set(o)} accessibilityRole="button" accessibilityState={{ selected: value === o }} className="h-8 justify-center rounded-full px-3 active:opacity-70" style={{ backgroundColor: value === o ? p.ink : p.surfaceSecondary }}>
          <Text type="body-xs" weight="medium" style={{ color: value === o ? p.inkForeground : p.foreground }}>{o}</Text>
        </Pressable>
      ))}
    </View>
  );
  const reasonBox = (value: string, set: (v: string) => void, placeholder: string) => (
    <TextInput value={value} onChangeText={set} placeholder={placeholder} placeholderTextColor={p.placeholder} multiline maxLength={500} accessibilityLabel="Reason"
      style={{ fontFamily: fonts.regular, fontSize: 14, color: p.foreground, borderWidth: 1, borderColor: p.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, minHeight: 64, textAlignVertical: "top" }} />
  );

  return (
    <AppScreen title="Membership plan" showBackButton onRefresh={() => { options.refetch(); requests.refetch(); }}>
      {error ? <View className="mb-4"><Alert type="error" message={error} onDismiss={() => setError(null)} /></View> : null}
      {notice ? <View className="mb-4"><Alert type="success" message={notice} onDismiss={() => setNotice(null)} /></View> : null}

      {/* Current plan */}
      <View className="mb-6 rounded-2xl bg-surface p-4" style={{ borderWidth: 1, borderColor: p.border }}>
        <Text type="body-xs" className="text-muted">Your plan</Text>
        {options.loading && !options.data ? (
          <Text type="body-sm" className="mt-1 text-muted">Loading…</Text>
        ) : current ? (
          <View className="mt-1 flex-row items-end justify-between gap-3">
            <Text className="flex-1 text-foreground" style={{ fontFamily: fonts.bold, fontSize: 20, letterSpacing: -0.3 }} numberOfLines={1}>{current.name}</Text>
            <Text type="body-sm" weight="semibold" className="text-foreground">{money(current.price, currency)}</Text>
          </View>
        ) : <Text type="body-sm" className="mt-1 text-muted">No active plan.</Text>}
      </View>

      {/* Requests waiting on someone */}
      {open.map((request) => (
        <View key={request.id} className="mb-6 rounded-2xl p-4" style={{ borderWidth: 1, borderColor: p.warning }}>
          <View className="flex-row items-center justify-between">
            <Text type="body-sm" weight="semibold" className="text-foreground">{label(request.request_type)} request</Text>
            <Badge tone="warning" label={request.status === "payment_pending" ? "Payment needed" : request.status === "offered" ? "Offer for you" : "With the gym"} />
          </View>
          <Text type="body-xs" className="mt-1 text-muted">{request.reason}</Text>
          {request.save_offer ? <Text type="body-sm" className="mt-2 text-foreground">{request.save_offer}</Text> : null}
          {request.decision_note ? <Text type="body-xs" className="mt-1 text-muted">Gym note: {request.decision_note}</Text> : null}
          {request.status === "payment_pending" ? (
            <Button className="mt-3" loading={busy} disabled={busy} onPress={() => void payUpgrade(request)}>{stripeDemoEnabled ? "Simulate payment" : "Pay difference"} · {money(request.amount_due, currency)}</Button>
          ) : null}
          {request.status === "offered" ? (
            <View className="mt-3 flex-row gap-2">
              <Button className="flex-1" size="sm" disabled={busy} onPress={() => void respond(request, true)}>{request.offer_type === "pause" ? "Accept pause" : "Accept offer"}</Button>
              <Button className="flex-1" size="sm" variant="secondary" disabled={busy} onPress={() => void respond(request, false)}>Decline & cancel</Button>
            </View>
          ) : null}
          {request.status === "pending" ? <Text type="body-xs" className="mt-2 text-muted">Your current plan stays in place while the gym reviews this.</Text> : null}
        </View>
      ))}

      {/* Other plans */}
      <Text type="body-sm" weight="semibold" className="mb-2 ml-1 text-foreground">Change plan</Text>
      {options.data?.plans.length ? (
        <View className="mb-6 overflow-hidden rounded-2xl bg-surface" style={{ borderWidth: 1, borderColor: p.border }}>
          {options.data.plans.map((plan, i) => {
            const kind = kindOf(plan);
            const diff = plan.price - (current?.price ?? 0);
            return (
              <Pressable key={plan.id} disabled={busy || !!pending} onPress={() => { setReason(""); setSelectedPlan(plan); }} accessibilityRole="button" accessibilityHint={pending ? "You already have a request open" : `${kind} to this plan`}
                className={`flex-row items-center gap-3 px-4 py-3.5 active:bg-surface-secondary ${i > 0 ? "border-t border-border" : ""}`} style={{ opacity: pending ? 0.5 : 1 }}>
                <View className="min-w-0 flex-1">
                  <Text type="body-sm" weight="semibold" className="text-foreground" numberOfLines={1}>{plan.name}</Text>
                  <Text type="body-xs" className="text-muted">{money(plan.price, plan.currency)} · {plan.billing_type.replace(/_/g, " ")}</Text>
                </View>
                <View className="items-end">
                  <Text type="body-xs" weight="semibold" style={{ color: kind === "Upgrade" ? p.accent : p.muted }}>{kind}</Text>
                  {diff !== 0 ? <Text type="body-xs" className="text-muted">{diff > 0 ? "+" : "−"}{money(Math.abs(diff), plan.currency)}</Text> : null}
                </View>
                <Ionicons name="chevron-forward" size={15} color={p.muted} />
              </Pressable>
            );
          })}
        </View>
      ) : (
        <Text type="body-sm" className="mb-6 ml-1 text-muted">No other plans right now. Ask the gym team if you need something different.</Text>
      )}

      {/* Past requests */}
      {past.length ? (
        <>
          <Text type="body-sm" weight="semibold" className="mb-2 ml-1 text-foreground">History</Text>
          <View className="mb-6 overflow-hidden rounded-2xl bg-surface" style={{ borderWidth: 1, borderColor: p.border }}>
            {past.map((r, i) => (
              <View key={r.id} className={`flex-row items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-border" : ""}`}>
                <View className="min-w-0 flex-1">
                  <Text type="body-sm" className="text-foreground">{label(r.request_type)}</Text>
                  <Text type="body-xs" className="text-muted" numberOfLines={1}>{new Date(r.created_at).toLocaleDateString()}{r.decision_note ? ` · ${r.decision_note}` : ""}</Text>
                </View>
                <Badge tone={r.status === "approved" || r.status === "completed" ? "success" : r.status === "rejected" ? "danger" : "neutral"} label={label(r.status)} />
              </View>
            ))}
          </View>
        </>
      ) : null}

      <Pressable disabled={busy || !!pending || !current} onPress={() => { setCancelReason(""); setCancelOpen(true); }} accessibilityRole="button" className="mb-4 flex-row items-center justify-center gap-1.5 py-3 active:opacity-60" style={{ opacity: pending || !current ? 0.4 : 1 }}>
        <Text type="body-sm" weight="semibold" className="text-danger">Cancel membership</Text>
      </Pressable>

      <PreviewStripeSheet open={previewOpen} onClose={() => setPreviewOpen(false)} kind="payment"
        onComplete={() => setNotice("Simulation complete. No payment was made and your plan has not changed.")} />

      {/* Confirm a plan change */}
      <FloatingSheet open={selectedPlan !== null} onClose={() => setSelectedPlan(null)} label="Change plan">
        {selectedPlan ? (
          <View>
            <Text type="body" weight="semibold" className="text-foreground">{kindOf(selectedPlan)} to {selectedPlan.name}</Text>
            <View className="my-3 overflow-hidden rounded-xl" style={{ borderWidth: 1, borderColor: p.border }}>
              {[
                { l: "From", v: current ? `${current.name} · ${money(current.price, currency)}` : "No plan" },
                { l: "To", v: `${selectedPlan.name} · ${money(selectedPlan.price, selectedPlan.currency)}` },
              ].map((row, i) => (
                <View key={row.l} className={`flex-row justify-between gap-3 px-3.5 py-2.5 ${i > 0 ? "border-t border-border" : ""}`}>
                  <Text type="body-xs" className="text-muted">{row.l}</Text>
                  <Text type="body-xs" weight="semibold" className="flex-1 text-right text-foreground" numberOfLines={1}>{row.v}</Text>
                </View>
              ))}
            </View>
            <Text type="body-xs" weight="semibold" className="mb-2 text-muted">WHY?</Text>
            {chips(["Want more classes", "Need to save money", "Schedule changed"], reason, setReason)}
            {reasonBox(reason, setReason, "Or tell the gym in your own words")}
            <Text type="body-xs" className="mt-2 text-muted">The gym reviews it. {kindOf(selectedPlan) === "Upgrade" ? "If approved you'll pay the prorated difference here." : "Your plan stays the same until it's approved."}</Text>
            <Button className="mt-4" loading={busy} disabled={reason.trim().length < 3}
              onPress={() => void submit(kindOf(selectedPlan) === "Switch" ? "transfer" : kindOf(selectedPlan).toLowerCase(), selectedPlan.id, reason)}>Send request</Button>
          </View>
        ) : null}
      </FloatingSheet>

      {/* Cancel */}
      <FloatingSheet open={cancelOpen} onClose={() => setCancelOpen(false)} label="Cancel membership">
        <View>
          <Text type="body" weight="semibold" className="text-foreground">Cancel your membership?</Text>
          <Text type="body-xs" className="mb-3 mt-1 text-muted">The gym reviews cancellations and may offer a pause instead.</Text>
          {chips(["Moving away", "Too expensive", "Not using it", "Injury"], cancelReason, setCancelReason)}
          {reasonBox(cancelReason, setCancelReason, "Anything else the gym should know?")}
          <View className="mt-4 flex-row gap-2">
            <Button className="flex-1" variant="secondary" onPress={() => setCancelOpen(false)}>Keep plan</Button>
            <Button className="flex-1" variant="danger" loading={busy} disabled={cancelReason.trim().length < 3}
              onPress={() => { setCancelOpen(false); void submit("cancel", null, cancelReason); }}>Request cancel</Button>
          </View>
        </View>
      </FloatingSheet>
    </AppScreen>
  );
}
