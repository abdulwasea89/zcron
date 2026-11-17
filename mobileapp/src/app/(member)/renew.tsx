import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { router } from "expo-router";
import { initStripe, useStripe } from "@stripe/stripe-react-native";

import { AppScreen } from "@/components/app-screen";
import { SectionCard } from "@/components/section-card";
import { PreviewStripeSheet, stripeDemoEnabled } from "@/components/preview-stripe-sheet";
import { Alert, Button } from "@/components/ui";
import { useGet } from "@/hooks/use-api";
import { api, ApiError } from "@/lib/api";
import { money, formatDay } from "@/lib/format";

type RenewalPlan = { plan_id: string; name: string; billing_type: string; total: number; currency: string; is_current: boolean };
type RenewalOptions = { member_status: string; current_period_end: string | null; plans: RenewalPlan[] };
type RenewalIntent = {
  payment_id: string; payment_intent_id: string; client_secret: string;
  connected_account_id: string; merchant_name: string; amount: number; currency: string;
};

/**
 * Renew by card. The card is entered in Stripe's payment sheet and charged on
 * the gym's own Stripe account; the server then asks Stripe whether it was
 * paid before the membership is extended.
 */
export default function Screen_renew() {
  const options = useGet<RenewalOptions>("/memberships/me/renewal");
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const plans = options.data?.plans ?? [];
  const planId = chosen ?? plans[0]?.plan_id ?? null;
  const plan = plans.find((p) => p.plan_id === planId) ?? null;
  const running = options.data?.member_status === "active" && options.data.current_period_end;

  const pay = async () => {
    if (!plan) return;
    if (stripeDemoEnabled) { setPreviewOpen(true); return; }
    setBusy(true); setError(null);
    try {
      const config = await api.get<{ publishable_key: string; connected_account_id: string }>("/memberships/me/payment-config");
      const intent = await api.post<RenewalIntent>("/memberships/me/renewal/payment-intent", { plan_id: plan.plan_id });
      // Direct charge on the gym's connected account (Stripe Connect Standard).
      await initStripe({ publishableKey: config.publishable_key, stripeAccountId: intent.connected_account_id, urlScheme: "mobileapp" });
      const init = await initPaymentSheet({
        paymentIntentClientSecret: intent.client_secret,
        merchantDisplayName: intent.merchant_name,
        returnURL: "mobileapp://stripe-redirect",
      });
      if (init.error) throw new Error(init.error.message);
      const sheet = await presentPaymentSheet();
      if (sheet.error) {
        setError(sheet.error.code === "Canceled" ? "Payment cancelled. No charge was made." : sheet.error.message);
        return;
      }
      const result = await api.post<{ status: string; current_period_end?: string | null }>(
        "/memberships/me/renewal/confirm-payment", { payment_intent_id: intent.payment_intent_id },
      );
      if (result.status === "processing") {
        setDone("Your bank is still processing the payment. Your membership updates as soon as it clears.");
      } else {
        setDone(result.current_period_end
          ? `Payment received. Your membership is active until ${formatDay(result.current_period_end)}.`
          : "Payment received. Your membership is active.");
      }
      options.refetch();
    } catch (e) {
      setError(e instanceof ApiError || e instanceof Error ? e.message : "Payment couldn't be completed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen title="Renew membership" subtitle="Pay by card in the app." showBackButton>
      <View className="gap-5">
        {error ? <Alert type="error" message={error} /> : null}
        {done ? <Alert type="success" message={done} /> : null}

        {done ? (
          <Button onPress={() => router.replace("/(member)/dashboard")}>Back to home</Button>
        ) : (
          <>
            <SectionCard title="Choose a plan">
              {options.loading && !options.data ? (
                <Text type="body-sm" color="muted">Loading plans…</Text>
              ) : options.error ? (
                <Text type="body-sm" color="muted">{options.error}</Text>
              ) : plans.length === 0 ? (
                <Text type="body-sm" color="muted">No plans are available to renew in the app. Contact your gym.</Text>
              ) : (
                <View className="gap-2">
                  {plans.map((p) => {
                    const selected = p.plan_id === planId;
                    return (
                      <Pressable
                        key={p.plan_id}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        onPress={() => setChosen(p.plan_id)}
                        className={`flex-row items-center justify-between rounded-xl border p-4 ${selected ? "border-accent bg-accent/10" : "border-border bg-surface"}`}
                      >
                        <View className="flex-1 pr-3">
                          <Text type="body" weight="semibold" className="text-foreground">{p.name}</Text>
                          {p.is_current ? <Text type="body-xs" color="muted">Your current plan</Text> : null}
                        </View>
                        <Text type="body" weight="semibold" className="text-foreground">{money(p.total, p.currency)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </SectionCard>

            {running ? (
              <Text type="body-xs" color="muted" className="px-1">
                Your current membership runs until {formatDay(options.data!.current_period_end!)}. Renewing now adds your next term after that date.
              </Text>
            ) : null}

            <Button loading={busy} disabled={!plan} onPress={() => void pay()}>
              {plan ? `${stripeDemoEnabled ? "Simulate payment" : "Pay"} ${money(plan.total, plan.currency)}` : "Choose a plan"}
            </Button>
            <Text type="body-xs" color="muted" className="px-1 text-center">
              {stripeDemoEnabled ? "Preview only. No charge will be made." : "Your card is entered on Stripe's secure payment sheet and paid directly to your gym."}
            </Text>
            <Button variant="ghost" onPress={() => router.push("/(member)/upload-receipt")}>
              I paid at the gym — upload a receipt
            </Button>
          </>
        )}
      </View>
      <PreviewStripeSheet open={previewOpen} onClose={() => setPreviewOpen(false)} kind="payment"
        onComplete={() => setDone("Simulation complete. No payment was made and your membership has not changed.")} />
    </AppScreen>
  );
}
