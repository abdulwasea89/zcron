import { useRef, useState } from "react";
import type { TextInputInstance } from "react-native";
import { TextInput, View } from "react-native";
import { router, Redirect } from "expo-router";

import { AuthScreen } from "@/components/auth-screen";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Field, FieldGroup } from "@/components/auth/field-group";
import { PasswordStrength } from "@/components/auth/password-strength";
import { useAuthStore } from "@/stores/auth-store";
import { api, ApiError } from "@/lib/api";
import { useJoinStore } from "@/stores/join-store";
import { signupPasswordSchema } from "@/lib/validations";
import { JOIN_FLOW, flowPosition } from "@/lib/flow";
import type { SignupSetPasswordOut } from "@/types/api";

export default function SetPassword() {
  // Joining another gym from the gym switcher: the account (and password) already exists.
  const signedIn = useAuthStore((st) => Boolean(st.accessToken));
  const { orgCode, email, referralCode, setMemberId, setSignupToken } = useJoinStore();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const confirmRef = useRef<TextInputInstance>(null);

  if (!email) {
    // Declarative: navigating imperatively during render crashes before the
    // root navigator mounts (e.g. on a deep link or restored session).
    return <Redirect href="/(auth)/register/org-code" />;
  }

  const handleSubmit = async () => {
    setError(null);
    setFieldErrors({});

    const parse = signupPasswordSchema.safeParse({
      password,
      confirm_password: confirmPassword,
    });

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
      const res = await api.post<SignupSetPasswordOut>("/memberships/signup/set-password", {
        org_code: orgCode,
        email,
        password: parse.data.password,
        referral_code: referralCode || undefined,
      });
      setMemberId(res.member_id);
      setSignupToken(res.signup_token);
      // Approval gyms: nothing to pay until the gym says yes.
      if (res.member_status === "pending_approval") router.replace("/(auth)/join/waiting");
      else router.push("/(auth)/join/pick-plan");
    } catch (e) {
      if (e instanceof ApiError) setError(e.message);
      else setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen
      title={signedIn ? "Confirm your password" : "Create a password"}
      subtitle={signedIn
        ? "You already have an Acron account, so enter your current password. It stays the same for all your gyms."
        : "You'll use this with your email and org code to sign in."}
      back
      progress={flowPosition(JOIN_FLOW, "/(auth)/join/set-password")}
      footer={
        <Button size="lg" loading={loading} onPress={handleSubmit}>
          Continue
        </Button>
      }
    >
      {error ? (
        <View className="mb-5">
          <Alert type="error" message={error} onDismiss={() => setError(null)} />
        </View>
      ) : null}

      <FieldGroup>
        <Field
          label="Password"
          placeholder="At least 12 characters"
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            setFieldErrors((p) => ({ ...p, password: "" }));
          }}
          autoComplete="new-password"
          secure
          autoFocus
          returnKeyType="next"
          onSubmitEditing={() => confirmRef.current?.focus()}
          submitBehavior="submit"
          error={fieldErrors.password}
        />
        <Field
          ref={confirmRef}
          label="Confirm password"
          placeholder="Type it again"
          value={confirmPassword}
          onChangeText={(t) => {
            setConfirmPassword(t);
            setFieldErrors((p) => ({ ...p, confirm_password: "" }));
          }}
          autoComplete="new-password"
          secure
          returnKeyType="go"
          onSubmitEditing={handleSubmit}
          error={fieldErrors.confirm_password}
        />
      </FieldGroup>

      <PasswordStrength value={password} />
    </AuthScreen>
  );
}
