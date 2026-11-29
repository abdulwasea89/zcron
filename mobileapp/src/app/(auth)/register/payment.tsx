import { useState } from "react";
import { View, useColorScheme } from "react-native";
import { Text } from "@/components/ui/text";
import { router, Redirect } from "expo-router";
import * as WebBrowser from "expo-web-browser";

import { AuthScreen } from "@/components/auth-screen";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Icon } from "@/components/icon";
import { api, ApiError } from "@/lib/api";
import { useRegisterStore } from "@/stores/register-store";
import { useAuthStore } from "@/stores/auth-store";
import { getPalette } from "@/lib/theme";
import { capitalize, getIndustry } from "@/lib/industries";
import { OWNER_FLOW, flowPosition } from "@/lib/flow";

/** Where /checkout/return hands control back to the app (app.json "scheme"). */
const CHECKOUT_RETURN = "mobileapp://checkout-return";

const TIER_PRICES: Record<string, string> = {
  starter: "$29",
  pro: "$79",
  enterprise: "Contact sales",
};

/** One line of the order summary. */
function SummaryRow({
  label,
  value,
  emphasis,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <View className="flex-row items-center justify-between">
      <Text type={emphasis ? "body" : "body-sm"} color={emphasis ? "default" : "muted"}>
        {label}
      </Text>
      <Text
        type={emphasis ? "body" : "body-sm"}
        weight={emphasis ? "bold" : "medium"}
        className="text-foreground"
      >
        {value}
      </Text>
    </View>
  );
}

export default function PaymentScreen() {
  const { email, gymDetails, selectedTier, onboarding, draft, reset } = useRegisterStore();
  const { setSession } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isDark = useColorScheme() === "dark";
  const p = getPalette(isDark);

  if (!email || !gymDetails || !selectedTier) {
    // Declarative: navigating imperatively during render crashes before the
    // root navigator mounts (e.g. on a deep link or restored session).
    return <Redirect href="/(auth)/register/step-1" />;
  }

  const handlePay = async () => {
    if (!onboarding) {
      setError("Your verification expired. Verify your email again to continue.");
      return;
    }
    setError(null);
    setLoading(true);
    // The setup workspace's own session: the app is not signed in until paid.
    const headers = {
      Authorization: `Bearer ${onboarding.accessToken}`,
      "X-Organization-Id": onboarding.orgId,
    };
    const optional = (value: string) => (value.trim() ? value.trim() : null);
    try {
      // 1. Hosted checkout: the card is entered on the provider's page, never here.
      const checkout = await api.post<{ checkout_url: string; session_id: string }>(
        "/organizations/onboarding/checkout",
        {
          full_name: draft.full_name || email,
          phone: optional(draft.phone),
          cnic: optional(draft.cnic),
          occupation: optional(draft.occupation),
          education: optional(draft.education),
          address: optional(draft.address),
          city: optional(draft.city),
          date_of_birth: optional(draft.date_of_birth),
          gender: optional(draft.gender),
          emergency_contact: optional(draft.emergency_contact),
          details: gymDetails,
          tier: selectedTier,
          return_to: "mobile",
        },
        { headers },
      );
      const browser = await WebBrowser.openAuthSessionAsync(checkout.checkout_url, CHECKOUT_RETURN);
      const cancelled = browser.type === "success" && browser.url.includes("result=cancelled");
      if (cancelled) {
        setError("Payment was cancelled. No charge was made.");
        return;
      }

      // 2. The server asks the provider whether this was paid; only then
      //    does the workspace unlock. Closing the browser early is handled the
      //    same way: if the provider says it is paid, setup completes.
      try {
        await api.post("/organizations/onboarding/confirm", { session_id: checkout.session_id }, { headers });
      } catch (e) {
        if (e instanceof ApiError && e.status === 402) {
          setError("The payment isn't confirmed yet. If you completed it, wait a moment and tap again.");
          return;
        }
        throw e;
      }

      // 3. Paid: sign in to the now-active workspace.
      const me = await api.get<{ user_id: string; org_id: string; role: string; member_id: string | null }>(
        "/auth/me", headers,
      );
      setSession(
        { accessToken: onboarding.accessToken, refreshToken: onboarding.refreshToken },
        { user_id: me.user_id, email, role: "owner", org_id: me.org_id, member_id: me.member_id },
      );
      reset();
      router.replace("/(admin)/dashboard");
    } catch (e) {
      if (e instanceof ApiError) setError(e.message);
      else setError("Payment couldn't start. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const price = TIER_PRICES[selectedTier];

  return (
    <AuthScreen
      title="Confirm and start"
      subtitle="Your first month is charged today."
      back
      progress={flowPosition(OWNER_FLOW, "/(auth)/register/payment")}
      footer={
        <Button size="lg" loading={loading} onPress={handlePay}>
          {`Start subscription · ${price}`}
        </Button>
      }
    >
      {error ? (
        <View className="mb-5">
          <Alert type="error" message={error} onDismiss={() => setError(null)} />
        </View>
      ) : null}

      <View className="gap-3 rounded-xl bg-surface p-5">
        <SummaryRow
          label={capitalize(getIndustry(gymDetails.industry).shortNoun)}
          value={gymDetails.name}
        />
        <SummaryRow
          label="Plan"
          value={selectedTier.charAt(0).toUpperCase() + selectedTier.slice(1)}
        />
        <SummaryRow label="Billing" value="Monthly" />
        <View className="my-1 h-px bg-border" />
        <SummaryRow label="Due today" value={price} emphasis />
      </View>

      <View className="mt-5 flex-row items-start gap-3 rounded-xl bg-surface p-4">
        <Icon name="lock.fill" android="lock" size={17} color={p.muted} />
        <Text type="body-sm" color="muted" className="flex-1">
          {"You'll enter your card on the payment provider's secure page. This app never sees or stores your card number."}
        </Text>
      </View>

      <Text type="body-xs" color="muted" className="mt-5 px-1 text-center">
        Your first month costs {price}. The checkout page shows the exact amount and whether it renews automatically.
      </Text>
    </AuthScreen>
  );
}
