import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import { AuthScreen } from "@/components/auth-screen";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { usePalette } from "@/hooks/use-palette";
import { useJoinStore } from "@/stores/join-store";

/**
 * Approved-enrollment gyms: the account is created and the request is with
 * the gym. Nothing to pay yet — once they approve, the member is notified,
 * signs in, and picks a plan and pays from there.
 */
export default function JoinWaitingScreen() {
  const p = usePalette();
  const orgName = useJoinStore((s) => s.orgName);
  return (
    <AuthScreen
      title="Request sent"
      subtitle={`${orgName || "The gym"} approves new members before they pay.`}
      footer={<Button size="lg" onPress={() => router.replace("/(auth)/login")}>Go to sign in</Button>}
    >
      <View className="items-center py-8">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-surface-secondary">
          <Ionicons name="time-outline" size={30} color={p.foreground} />
        </View>
        <Text type="body" weight="semibold" className="mt-4 text-center text-foreground">Waiting for approval</Text>
        <Text type="body-sm" className="mt-2 px-4 text-center text-muted">
          We’ll email you when the gym approves your request. Then sign in with the gym code, your email and password to choose a plan and pay.
        </Text>
      </View>
    </AuthScreen>
  );
}
