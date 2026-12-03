import { useRef, useState } from "react";
import type { TextInputInstance } from "react-native";
import { Pressable, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";

import { AuthScreen } from "@/components/auth-screen";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Text } from "@/components/ui/text";
import { Field, FieldGroup } from "@/components/auth/field-group";
import { routeForRole } from "@/components/auth-guard";
import { api, ApiError } from "@/lib/api";
import { useAuthStore, type UserRole } from "@/stores/auth-store";
import type { MeResponse } from "@/types/api";

/**
 * Accept a staff invite (manager, trainer or front desk). The gym's owner or a
 * manager creates the invite for your email; you enter its code here.
 *
 * - New to Zcron: choose a password (and your name).
 * - Already have an account (any gym, any role): enter that account's current
 *   password — the backend requires it, so an invite can never take over an
 *   existing account.
 *
 * On success you're signed in to the gym in your new role.
 */
export default function StaffInviteScreen() {
  const signedIn = useAuthStore((s) => Boolean(s.accessToken && s.user));
  const currentUser = useAuthStore((s) => s.user);
  const setSession = useAuthStore((s) => s.setSession);
  const params = useLocalSearchParams<{ code?: string }>();
  const [code, setCode] = useState(params.code ?? "");
  const [fullName, setFullName] = useState(currentUser?.full_name ?? "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const submit = async () => {
    setError(null);
    if (code.trim().length < 4) return setError("Enter the invite code from your email.");
    if (fullName.trim().length < 2) return setError("Enter your name.");
    if (!password) return setError("Enter your password.");
    setLoading(true);
    try {
      const res = await api.post<{ access_token: string; refresh_token: string; organization_id: string; role: string }>(
        "/staff/invites/redeem",
        { code: code.trim(), full_name: fullName.trim(), password },
        { idempotent: true },
      );
      // The redeem response has no user details; ask the new gym who we are.
      const scoped = { Authorization: `Bearer ${res.access_token}`, "X-Organization-Id": res.organization_id };
      const who = await api.get<MeResponse>("/auth/me", scoped);
      // The invite's own email (not whoever was signed in on this phone before).
      const profile = await api.get<{ email: string }>("/auth/me/profile", scoped).catch(() => null);
      const role = who.role as UserRole;
      setSession(
        { accessToken: res.access_token, refreshToken: res.refresh_token },
        { user_id: who.user_id, email: profile?.email ?? currentUser?.email ?? "", role, org_id: who.org_id, member_id: who.member_id, member_status: who.member_status, full_name: fullName.trim() },
      );
      router.replace(routeForRole(role));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't accept the invite. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen
      title="Join your team"
      subtitle="Enter the staff invite code your gym sent to your email."
      back
      footer={<Button size="lg" loading={loading} onPress={submit}>Accept invite</Button>}
    >
      {error ? <View className="mb-5"><Alert type="error" message={error} onDismiss={() => setError(null)} /></View> : null}

      <FieldGroup title="Your invite">
        <Field
          label="Invite code"
          placeholder="From your invite email"
          value={code}
          onChangeText={(t) => setCode(t.toUpperCase())}
          autoCapitalize="characters"
          autoCorrect={false}
          autoFocus={!params.code}
          returnKeyType="next"
          onSubmitEditing={() => nameRef.current?.focus()}
          submitBehavior="submit"
        />
        <Field
          ref={nameRef}
          label="Your name"
          placeholder="As your team will see it"
          value={fullName}
          onChangeText={setFullName}
          autoComplete="name"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          submitBehavior="submit"
        />
      </FieldGroup>

      <View className="mt-6">
        <FieldGroup title={signedIn ? "Your current password" : "Password"}>
          <Field
            ref={passwordRef}
            label="Password"
            placeholder={signedIn ? "The password you sign in with" : "New: 12+ characters · existing: your password"}
            value={password}
            onChangeText={setPassword}
            autoComplete={signedIn ? "current-password" : "password"}
            secure
            returnKeyType="go"
            onSubmitEditing={submit}
          />
        </FieldGroup>
        <Text type="body-xs" className="mt-2 px-1 text-muted">
          {signedIn
            ? "You already have an Zcron account. Your password stays the same for all your gyms."
            : "New to Zcron? Choose a password (12+ characters, mixed case, a number and a symbol). Already have an account at another gym? Enter that password instead."}
        </Text>
        <Pressable onPress={() => router.replace("/(auth)/redeem")} accessibilityRole="link" className="mt-5 self-start px-1 active:opacity-60">
          <Text type="body-sm" weight="semibold" className="text-accent">Got a member invite instead?</Text>
        </Pressable>
      </View>
    </AuthScreen>
  );
}
