import { useState } from "react";
import { Pressable, Text as RNText, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";

import { Text } from "@/components/ui/text";
import { Sheet, SheetTitle } from "@/components/ui/sheet";
import { ToneIcon } from "@/components/surface";
import { Illustration } from "@/components/illustrations";
import { RedirectAuthedUser } from "@/components/auth-guard";
import { usePalette } from "@/hooks/use-palette";
import { fonts, space } from "@/lib/theme";
import { useAuthStore } from "@/stores/auth-store";
import { useOnboardingStore } from "@/stores/onboarding-store";

/**
 * Welcome. One illustration, one line, two buttons — Log in for returning
 * people, Sign up for new ones. Sign up asks a single question (run a gym, or
 * join one) in a sheet. First launch goes through onboarding first.
 */
export default function WelcomeScreen() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [signupOpen, setSignupOpen] = useState(false);
  const onboarded = useOnboardingStore((s) => s.seen);
  const onboardingHydrated = useOnboardingStore((s) => s.hydrated);
  const signedIn = useAuthStore((s) => Boolean(s.accessToken && s.user));

  if (!signedIn && onboardingHydrated && !onboarded) return <Redirect href="/intro" />;

  const choose = (path: "/(auth)/register/step-1" | "/(auth)/register/org-code") => {
    setSignupOpen(false);
    router.push(path);
  };

  return (
    <View className="flex-1 bg-background">
      <RedirectAuthedUser />

      <View>
        <Illustration scene="orbit" fadeTo={p.background} height={Math.min(Math.round(height * 0.55), 480)} />
        <View className="absolute left-0 right-0 flex-row items-center gap-2" style={{ top: insets.top + 14, paddingHorizontal: space.gutter }}>

          <Text accessibilityRole="header" style={{ fontFamily: fonts.bold, fontSize: 20, letterSpacing: -0.4, color: "#ffffff" }}>Acron</Text>
        </View>
      </View>

      <View className="flex-1 justify-between" style={{ paddingHorizontal: space.gutter + 4, paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
        <View>
          <Text maxFontSizeMultiplier={1.15} style={{ fontFamily: fonts.bold, fontSize: 30, lineHeight: 36, letterSpacing: -0.8 }} className="text-foreground">
            Run your gym.{"\n"}
            <RNText style={{ fontFamily: fonts.bold, color: p.accent }}>Not the paperwork.</RNText>
          </Text>
          <Text type="body" className="mt-3 text-muted" style={{ lineHeight: 22, maxWidth: 330 }}>
            Memberships, payments, classes and staff — for owners, trainers and members.
          </Text>
        </View>

        <View className="flex-row gap-3">
          <Pressable onPress={() => router.push("/(auth)/login")} accessibilityRole="button" className="min-h-[48px] flex-1 items-center justify-center rounded-full bg-surface-tertiary active:opacity-80">
            <Text type="body" weight="semibold" className="text-foreground">Log in</Text>
          </Pressable>
          <Pressable onPress={() => setSignupOpen(true)} accessibilityRole="button" className="min-h-[48px] flex-1 items-center justify-center rounded-full active:opacity-85" style={{ backgroundColor: p.ink }}>
            <Text type="body" weight="semibold" style={{ color: p.inkForeground }}>Sign up</Text>
          </Pressable>
        </View>
      </View>

      <Sheet isOpen={signupOpen} onOpenChange={setSignupOpen}>
        <SheetTitle>How will you use Acron?</SheetTitle>
        <View className="gap-2.5 pb-2">
          {([
            { title: "I run a gym", detail: "Set up your gym and invite your team.", icon: "building.2", android: "storefront", tone: "accent", path: "/(auth)/register/step-1" },
            { title: "I’m a member", detail: "Join your gym with its code.", icon: "person.2", android: "group", tone: "neutral", path: "/(auth)/register/org-code" },
          ] as const).map((o) => (
            <Pressable
              key={o.title}
              onPress={() => choose(o.path)}
              accessibilityRole="button"
              accessibilityHint={o.detail}
              className="min-h-[72px] flex-row items-center gap-3.5 rounded-2xl bg-surface-secondary px-4 py-3.5 active:opacity-80"
            >
              <ToneIcon icon={o.icon} android={o.android} tone={o.tone} size={44} />
              <View className="min-w-0 flex-1">
                <Text type="body" weight="semibold" className="text-foreground">{o.title}</Text>
                <Text type="body-sm" className="mt-0.5 text-muted">{o.detail}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={p.muted} />
            </Pressable>
          ))}
        </View>
      </Sheet>
    </View>
  );
}
