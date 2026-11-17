import { useRef, useState } from "react";
import type { TextInputInstance } from "react-native";
import { TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";

import { AuthScreen } from "@/components/auth-screen";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Field, FieldGroup } from "@/components/auth/field-group";
import { PasswordStrength } from "@/components/auth/password-strength";
import { api, ApiError } from "@/lib/api";
import { useJoinStore } from "@/stores/join-store";
import { redeemSchema } from "@/lib/validations";
import type { SignupSetPasswordOut } from "@/types/api";

export default function RedeemInvite() {
  const { setOrg, setEmail: setJoinEmail, setMemberId, setSignupToken } = useJoinStore();
  const params = useLocalSearchParams<{ code?: string; org_code?: string; email?: string }>();
  const [form, setForm] = useState({
    org_code: (params.org_code ?? "").toUpperCase(),
    email: params.email ?? "",
    code: params.code ?? "",
    password: "",
    confirm_password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const emailRef = useRef<TextInputInstance>(null);
  const codeRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  const update = (field: keyof typeof form, value: string) => {
    setForm((p) => ({ ...p, [field]: value }));
    setFieldErrors((p) => ({ ...p, [field]: "" }));
  };

  const handleSubmit = async () => {
    setError(null);
    setFieldErrors({});

    const parse = redeemSchema.safeParse(form);
    if (!parse.success) {
      const errs: Record<string, string> = {};
      for (const issue of parse.error.issues) {
        const field = issue.path.join(".");
        if (!errs[field]) errs[field] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const result = await api.post<SignupSetPasswordOut>("/memberships/invite/redeem", {
        org_code: parse.data.org_code,
        email: parse.data.email,
        code: parse.data.code,
        password: parse.data.password,
      });

      /* Plan selection reads the join store, so seed it here — without this the
         next screen finds no org code and bounces back to the start. */
      setOrg(parse.data.org_code, "", "");
      setJoinEmail(parse.data.email);
      setMemberId(result.member_id);
      setSignupToken(result.signup_token);
      router.push("/(auth)/join/pick-plan");
    } catch (e) {
      if (e instanceof ApiError) setError(e.message);
      else setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen
      title="Redeem your invite"
      subtitle="Your organization emailed you a code that's tied to your address."
      back
      footer={
        <Button size="lg" loading={loading} onPress={handleSubmit}>
          Redeem invite
        </Button>
      }
    >
      {error ? (
        <View className="mb-5">
          <Alert type="error" message={error} onDismiss={() => setError(null)} />
        </View>
      ) : null}

      <FieldGroup title="Your invite">
        <Field
          label="Org code"
          placeholder="IRON-PULS-3K9"
          value={form.org_code}
          onChangeText={(t) => update("org_code", t.toUpperCase())}
          autoCapitalize="characters"
          autoCorrect={false}
          autoFocus={!params.org_code}
          returnKeyType="next"
          onSubmitEditing={() => emailRef.current?.focus()}
          submitBehavior="submit"
          error={fieldErrors.org_code}
        />
        <Field
          ref={emailRef}
          label="Email"
          placeholder="you@example.com"
          value={form.email}
          onChangeText={(t) => update("email", t)}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          returnKeyType="next"
          onSubmitEditing={() => codeRef.current?.focus()}
          submitBehavior="submit"
          error={fieldErrors.email}
        />
        <Field
          ref={codeRef}
          label="Invite code"
          placeholder="From your invite email"
          value={form.code}
          onChangeText={(t) => update("code", t)}
          // Invite codes are case-sensitive (e.g. hnSG7Ok5z…): never capitalize.
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          submitBehavior="submit"
          error={fieldErrors.code}
        />
      </FieldGroup>

      <View className="mt-6">
        <FieldGroup title="Set a password">
          <Field
            ref={passwordRef}
            label="Password"
            placeholder="At least 12 characters"
            value={form.password}
            onChangeText={(t) => update("password", t)}
            autoComplete="new-password"
            secure
            returnKeyType="next"
            onSubmitEditing={() => confirmRef.current?.focus()}
            submitBehavior="submit"
            error={fieldErrors.password}
          />
          <Field
            ref={confirmRef}
            label="Confirm password"
            placeholder="Type it again"
            value={form.confirm_password}
            onChangeText={(t) => update("confirm_password", t)}
            autoComplete="new-password"
            secure
            returnKeyType="go"
            onSubmitEditing={handleSubmit}
            error={fieldErrors.confirm_password}
          />
        </FieldGroup>

        <PasswordStrength value={form.password} />
      </View>
    </AuthScreen>
  );
}
