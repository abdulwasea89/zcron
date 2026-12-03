import { useEffect, useState } from "react";
import { View, useColorScheme } from "react-native";
import { Text } from "@/components/ui/text";
import { router, Redirect } from "expo-router";

import { AuthScreen } from "@/components/auth-screen";
import { PreviewStripeSheet, stripeDemoEnabled } from "@/components/preview-stripe-sheet";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Icon } from "@/components/icon";
import { api, ApiError } from "@/lib/api";
import { useJoinStore } from "@/stores/join-store";
import { useAuthStore } from "@/stores/auth-store";
import { getPalette } from "@/lib/theme";
import { JOIN_FLOW, flowPosition } from "@/lib/flow";
import type { LoginResponse, PublicPlanOut } from "@/types/api";
import { payWithSafepay, type SafepayCheckout } from "@/lib/safepay";

export default function JoinPay() {
  const { orgCode, email, signupToken, selectedPlanId, orgName, reset } = useJoinStore();
  const { setSession } = useAuthStore();
  const [plan, setPlan] = useState<PublicPlanOut | null>(null);
  const [promoCode, setPromoCode] = useState("");
  const [quote, setQuote] = useState<{ plan_price: number; joining_fee: number; discount_amount: number; tax_amount: number; total: number; currency: string } | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [safepay, setSafepay] = useState<boolean | null>(null);
  const isDark = useColorScheme() === "dark";
  const p = getPalette(isDark);

  /* Re-fetched rather than carried through the store: this is the last screen
     before a charge, and the amount shown here should come from the server that
     will actually bill it, not from a value cached three screens ago. */
  useEffect(() => {
    if (!orgCode || !selectedPlanId) return;
    api
      .get<PublicPlanOut[]>(`/memberships/signup/plans?org_code=${orgCode}`)
      .then((plans) => setPlan(plans.find((x) => x.id === selectedPlanId) ?? null))
      .catch(() => setPlan(null));
  }, [orgCode, selectedPlanId]);

  useEffect(() => {
    if (!orgCode) return;
    api.get<{ safepay: boolean }>(`/memberships/signup/payment-providers?org_code=${encodeURIComponent(orgCode)}`)
      .then((r) => setSafepay(r.safepay))
      .catch(() => setSafepay(false));
  }, [orgCode]);

  useEffect(() => {
    if (!orgCode || !email || !selectedPlanId || !signupToken) return;
    let cancelled = false;
    setQuote(null);
    api.post<typeof quote>("/memberships/signup/quote", {
      org_code: orgCode, email, signup_token: signupToken, plan_id: selectedPlanId, promo_code: promoCode.trim() || null,
    }).then((result) => {
      if (!cancelled) { setQuote(result); setQuoteError(null); }
    }).catch((e) => {
      if (!cancelled) { setQuoteError((e as ApiError).message); setQuote(null); }
    });
    return () => { cancelled = true; };
  }, [orgCode, email, signupToken, selectedPlanId, promoCode]);

  if (!orgCode || !email || !selectedPlanId || !signupToken) {
    // Declarative: navigating imperatively during render crashes before the
    // root navigator mounts (e.g. on a deep link or restored session).
    return <Redirect href="/(auth)/register/org-code" />;
  }

  const useSafepay = safepay === true && (quote?.total ?? 0) > 0;
  const demo = stripeDemoEnabled && !useSafepay;

  const signIn = (res: LoginResponse) => {
    setSession(
      { accessToken: res.access_token, refreshToken: res.refresh_token },
      {
        user_id: res.user.user_id,
        email,
        role: "member",
        org_id: res.user.org_id,
        member_id: res.user.member_id,
        member_status: res.user.member_status,
      },
    );
    reset();
    router.replace("/(member)/dashboard");
  };

  const handleSafepay = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const who = { org_code: orgCode, signup_token: signupToken };
      const checkout = await api.post<SafepayCheckout>("/memberships/signup/safepay-checkout", {
        ...who, plan_id: selectedPlanId, promo_code: promoCode.trim() || null,
      });
      const { result, cancelled } = await payWithSafepay(checkout, () =>
        api.post<{ status: string; session: LoginResponse | null }>(
          "/memberships/signup/safepay-confirm", { ...who, payment_id: checkout.payment_id },
        ));
      if (result.session) signIn(result.session);
      else setError(cancelled ? "Payment was cancelled. No charge was made."
        : "Safepay hasn't confirmed the payment yet. If you paid, wait a moment and tap again.");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Payment failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handlePay = async () => {
    if (useSafepay) { await handleSafepay(); return; }
    if (stripeDemoEnabled) { setPreviewOpen(true); return; }
    setError(null);
    setLoading(true);
    try {
      const res = await api.post<LoginResponse>(
        "/memberships/signup/pay",
        {
          org_code: orgCode,
          email,
          signup_token: signupToken,
          plan_id: selectedPlanId,
          promo_code: promoCode.trim() || null,
          payment_token: "tok_stub",
        },
        { idempotent: true },
      );

      signIn(res);
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.status === 409) setError("This payment is already going through. Give it a moment.");
        else setError(e.message);
      } else {
        setError("Payment failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const amount = quote ? `${quote.currency} ${quote.total.toFixed(2)}` : null;

  return (
    <AuthScreen
      title="Confirm and join"
      subtitle="Your membership activates the moment this goes through."
      back
      progress={flowPosition(JOIN_FLOW, "/(auth)/join/pay")}
      footer={
        <Button size="lg" loading={loading} disabled={!quote || safepay === null} onPress={handlePay}>
          {amount ? (demo ? `Simulate payment · ${amount}` : quote?.total === 0 ? "Activate membership" : `Pay ${amount}${useSafepay ? " with Safepay" : ""}`) : "Loading total…"}
        </Button>
      }
    >
      {error ? (
        <View className="mb-5">
          <Alert type="error" message={error} onDismiss={() => setError(null)} />
        </View>
      ) : null}
      {notice ? <View className="mb-5"><Alert type="info" message={notice} onDismiss={() => setNotice(null)} /></View> : null}
      {quoteError ? <View className="mb-5"><Alert type="error" message={quoteError} onDismiss={() => setQuoteError(null)} /></View> : null}
      <PreviewStripeSheet open={previewOpen} onClose={() => setPreviewOpen(false)} kind="payment"
        onComplete={() => setNotice("Simulation complete. No payment was made and your membership has not changed.")} />

      <View className="gap-3 rounded-xl bg-surface p-5">
        <View className="flex-row items-center justify-between">
          <Text type="body-sm" color="muted">
            Organization
          </Text>
          <Text type="body-sm" weight="medium" className="text-foreground">
            {orgName || orgCode}
          </Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text type="body-sm" color="muted">
            Plan
          </Text>
          <Text type="body-sm" weight="medium" className="text-foreground">
            {plan?.name ?? "—"}
          </Text>
        </View>
        <View className="my-1 h-px bg-border" />
        {quote && <>
          <View className="flex-row justify-between"><Text type="body-sm" color="muted">Plan price</Text><Text type="body-sm">{quote.currency} {quote.plan_price.toFixed(2)}</Text></View>
          {quote.joining_fee > 0 && <View className="flex-row justify-between"><Text type="body-sm" color="muted">Joining fee</Text><Text type="body-sm">{quote.currency} {quote.joining_fee.toFixed(2)}</Text></View>}
          {quote.discount_amount > 0 && <View className="flex-row justify-between"><Text type="body-sm" color="muted">Promo discount</Text><Text type="body-sm">−{quote.currency} {quote.discount_amount.toFixed(2)}</Text></View>}
          {quote.tax_amount > 0 && <View className="flex-row justify-between"><Text type="body-sm" color="muted">Tax</Text><Text type="body-sm">{quote.currency} {quote.tax_amount.toFixed(2)}</Text></View>}
        </>}
        <View className="flex-row items-center justify-between">
          <Text type="body" className="text-foreground">
            Due now
          </Text>
          <Text type="body" weight="bold" className="text-foreground">
            {amount ?? "—"}
          </Text>
        </View>
      </View>

      <View className="mt-5"><Input label="Promo code (optional)" value={promoCode} onChangeText={setPromoCode} autoCapitalize="characters" placeholder="Enter a code" /></View>

      <View className="mt-5 flex-row items-start gap-3 rounded-xl bg-surface p-4">
        <Icon name="lock.fill" android="lock" size={17} color={p.muted} />
        <Text type="body-sm" color="muted" className="flex-1">
          {useSafepay
            ? "You pay on Safepay\u2019s secure page inside the app, directly to the gym. We never see your card."
            : "Tapping twice can\u2019t charge you twice \u2014 each payment carries a one-time key that the server refuses to reuse."}
        </Text>
      </View>
    </AuthScreen>
  );
}
