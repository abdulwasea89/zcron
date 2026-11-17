import { useRef, useState } from "react";
import type { TextInputInstance } from "react-native";
import { Pressable, TextInput, View } from "react-native";
import { Text } from "@/components/ui/text";
import { Redirect, router } from "expo-router";

import { AuthScreen } from "@/components/auth-screen";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Field, FieldGroup } from "@/components/auth/field-group";
import { api, ApiError } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { routeForRole } from "@/components/auth-guard";
import { memberLoginSchema } from "@/lib/validations";
import type { LoginResponse, MemberLoginRequest } from "@/types/api";

export default function LoginScreen() {
  const { setSession, user, accessToken, isHydrated } = useAuthStore();
  const [orgCode, setOrgCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const remember = false;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Return advances to the next field rather than dismissing the keyboard.
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const orgCodeRef = useRef<TextInputInstance>(null);

  if (isHydrated && accessToken && user) {
    return <Redirect href={routeForRole(user.role)} />;
  }

  const clearError = (field: string) => setFieldErrors((p) => ({ ...p, [field]: "" }));

  const handleLogin = async () => {
    setError(null);
    setFieldErrors({});

    const parse = memberLoginSchema.safeParse({
      org_code: orgCode,
      email,
      password,
      remember,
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
      const body: MemberLoginRequest = { org_code: orgCode, email, password, remember };

      const res = orgCode
        ? await api.post<LoginResponse>("/auth/member-login", body)
        : await api.post<LoginResponse>("/auth/login", body);

      setSession(
        { accessToken: res.access_token, refreshToken: res.refresh_token },
        {
          user_id: res.user.user_id,
          email: res.user.email,
          role: res.user.role as any,
          org_id: res.user.org_id,
          member_id: res.user.member_id,
          member_status: res.user.member_status,
        },
      );

      if (res.requires_mfa) {
        router.replace("/(auth)/mfa");
        return;
      }

      const role = res.user.role;
      if (role === "trainer" || role === "front_desk") router.replace("/(staff)/dashboard");
      else if (role === "owner" || role === "manager") router.replace("/(admin)/dashboard");
      else router.replace("/(member)/dashboard");
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.status === 401) setError("Invalid credentials. Please try again.");
        else if (e.status === 428) {
          setError(null);
          router.replace("/(auth)/mfa");
        } else setError(e.message);
      } else {
        const cause = e instanceof Error ? e.message : String(e);
        setError(`Network error. Check your connection. (${cause})`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen
      title="Welcome back"
      subtitle="For owners, managers, trainers, front desk and members: sign in with your gym's code."
      back
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      footer={
        <View className="gap-1">
          <Button loading={loading} onPress={handleLogin}>
            Sign in
          </Button>
          <Pressable onPress={() => router.push("/(auth)/magic-link")} hitSlop={6} accessibilityRole="button" className="min-h-10 items-center justify-center active:opacity-60">
            <Text type="body-sm" weight="semibold" className="text-foreground">Email me a sign-in link instead</Text>
          </Pressable>
          {/* Not signed up yet: one tap to the right start for each kind of person. */}
          <Text type="body-xs" className="mt-1 text-center text-muted">New here?</Text>
          <View className="flex-row flex-wrap justify-center gap-x-3 gap-y-1 pb-1">
            {([
              { label: "I have a code", href: "/(auth)/code" },
              { label: "Register a gym", href: "/(auth)/register/step-1" },
            ] as const).map((l) => (
              <Pressable key={l.label} onPress={() => router.push(l.href)} hitSlop={6} accessibilityRole="link" className="min-h-8 justify-center active:opacity-60">
                <Text type="body-xs" weight="semibold" className="text-accent">{l.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      }
    >
      {error ? (
        <View className="mb-4">
          <Alert type="error" message={error} onDismiss={() => setError(null)} />
        </View>
      ) : null}

      <FieldGroup>
        <Field
          ref={orgCodeRef}
          label="Gym code"
          placeholder="IRON-PULS-3K9"
          value={orgCode}
          onChangeText={(t) => {
            setOrgCode(t.toUpperCase());
            clearError("org_code");
          }}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="next"
          onSubmitEditing={() => emailRef.current?.focus()}
          submitBehavior="submit"
          error={fieldErrors.org_code}
        />

        <Field
          ref={emailRef}
          label="Email"
          placeholder="you@example.com"
          value={email}
          onChangeText={(t) => {
            setEmail(t);
            clearError("email");
          }}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          submitBehavior="submit"
          error={fieldErrors.email}
        />

        <Field
          ref={passwordRef}
          label="Password"
          placeholder="Your password"
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            clearError("password");
          }}
          autoComplete="current-password"
          secure
          returnKeyType="go"
          onSubmitEditing={handleLogin}
          error={fieldErrors.password}
        />
      </FieldGroup>

      <View className="mt-3 flex-row items-center justify-between px-1">
        <Pressable onPress={() => router.push("/(auth)/recover-codes")} hitSlop={8} accessibilityRole="button" className="active:opacity-60">
          <Text type="body-xs" weight="semibold" className="text-muted">Forgot gym code?</Text>
        </Pressable>
        <Pressable onPress={() => router.push("/(auth)/forgot-password")} hitSlop={8} accessibilityRole="button" className="active:opacity-60">
          <Text type="body-xs" weight="semibold" className="text-accent">Forgot password?</Text>
        </Pressable>
      </View>
    </AuthScreen>
  );
}
