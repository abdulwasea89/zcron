import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";

import { AuthScreen } from "@/components/auth-screen";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Text } from "@/components/ui/text";
import { Field, FieldGroup } from "@/components/auth/field-group";
import { api, ApiError } from "@/lib/api";
import { useJoinStore } from "@/stores/join-store";
import type { SignupStartOut } from "@/types/api";

/** Gym codes read like IRON-PULS-3K9: short uppercase groups joined by hyphens. */
const GYM_CODE = /^[A-Z0-9]{2,}(-[A-Z0-9]{2,}){1,4}$/;

/**
 * One way in for everyone who isn't registering a gym: type whatever code you
 * were given and we work out what it is.
 *   STAFF-…        → staff invite (manager, trainer, front desk)
 *   IRON-PULS-3K9  → a gym's code → join as a member
 *   anything else  → a member invite code from an email
 */
export default function HaveACodeScreen() {
  const { setOrg } = useJoinStore();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = async () => {
    const raw = code.trim();
    const upper = raw.toUpperCase();
    setError(null);
    if (raw.length < 4) return setError("Enter the code you were given.");

    if (upper.startsWith("STAFF-")) {
      router.push({ pathname: "/(auth)/staff-invite", params: { code: upper } });
      return;
    }
    if (GYM_CODE.test(upper)) {
      setLoading(true);
      try {
        const res = await api.post<SignupStartOut>("/memberships/signup/start", { org_code: upper });
        setOrg(upper, res.organization_name, res.organization_id);
        router.push("/(auth)/join/verify-email");
      } catch (e) {
        setError(e instanceof ApiError && e.status !== 404 ? e.message : "We couldn't find a gym with that code. Check it and try again.");
      } finally {
        setLoading(false);
      }
      return;
    }
    // Long one-time token: a member invite from an email.
    router.push({ pathname: "/(auth)/redeem", params: { code: raw } });
  };

  return (
    <AuthScreen
      title="Enter your code"
      subtitle="Your gym code, or the invite code from your email. We'll take it from there."
      back
      footer={<Button size="lg" loading={loading} onPress={go}>Continue</Button>}
    >
      {error ? <View className="mb-5"><Alert type="error" message={error} onDismiss={() => setError(null)} /></View> : null}
      <FieldGroup title="Your code">
        <Field
          label="Code"
          placeholder="e.g. IRON-PULS-3K9"
          value={code}
          onChangeText={(t) => { setCode(t); setError(null); }}
          autoCapitalize="characters"
          autoCorrect={false}
          autoFocus
          returnKeyType="go"
          onSubmitEditing={go}
        />
      </FieldGroup>
      <View className="mt-4 gap-1.5 px-1">
        <Text type="body-xs" className="text-muted">• Joining as a member? Use your gym’s code.</Text>
        <Text type="body-xs" className="text-muted">• Manager, trainer or front desk? Use the STAFF- code from your invite.</Text>
        <Text type="body-xs" className="text-muted">• Got an invite email from your gym? Paste its code.</Text>
      </View>
    </AuthScreen>
  );
}
