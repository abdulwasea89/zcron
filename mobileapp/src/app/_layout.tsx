import "@/global.css";

import { useEffect, useMemo } from "react";
import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router/react-navigation";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import { useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { HeroUINativeProvider } from "heroui-native";
import { StripeProvider } from "@stripe/stripe-react-native";

import { useAuthStore } from "@/stores/auth-store";
import { toOrgSummary, useOrgStore } from "@/stores/org-store";
import { useNotificationStore } from "@/stores/notification-store";
import { api, warmBackend } from "@/lib/api";
import { restartRealtime, stopRealtime } from "@/lib/realtime";
import { cleanupStaleKeys } from "@/lib/idempotency";
import { BlurTargetProvider } from "@/components/blur-target";
import { BrandSplash } from "@/components/brand-splash";
import { ThemeReveal } from "@/components/theme-reveal";
import { AssistantOverlay } from "@/components/assistant/assistant-overlay";
import { GymSwitcherHost } from "@/components/gym-switcher";
import { SafepayCheckoutHost } from "@/components/safepay-checkout-host";
import { getPalette } from "@/lib/theme";
import type { OrgSummaryResponse, UnreadCountOut } from "@/types/api";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const palette = getPalette(isDark);

  /* Plus Jakarta Sans, one family name per weight (Android can't synthesize
     weights for custom fonts). Keys match `fonts` in `src/lib/theme.ts` and
     the `--font-*` variables in global.css. The splash holds until they load;
     a load error falls back to the system font. */
  const [fontsLoaded, fontError] = useFonts({
    "PlusJakartaSans-Regular": PlusJakartaSans_400Regular,
    "PlusJakartaSans-Medium": PlusJakartaSans_500Medium,
    "PlusJakartaSans-SemiBold": PlusJakartaSans_600SemiBold,
    "PlusJakartaSans-Bold": PlusJakartaSans_700Bold,
  });

  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isLoading = useAuthStore((s) => s.isLoading);
  const accessToken = useAuthStore((s) => s.accessToken);
  const setOrgs = useOrgStore((s) => s.setOrgs);
  const setActiveOrg = useOrgStore((s) => s.setActiveOrg);
  const activeOrgId = useOrgStore((s) => s.activeOrg?.id);
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount);

  /**
   * React Navigation paints every screen with its own theme background before
   * our views mount. Its default is a light gray regardless of color scheme, so
   * without this the app flashes — and shows — white behind HeroUI's dark
   * surfaces. Same reason for the system window color underneath.
   */
  const navTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: palette.background,
        card: palette.surface,
        text: palette.foreground,
        border: palette.border,
        primary: palette.accent,
      },
    };
  }, [isDark, palette]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(palette.background);
  }, [palette.background]);

  // Wake the hosted API and database while the splash / login screen is up.
  useEffect(() => {
    warmBackend();
  }, []);

  useEffect(() => {
    if (isHydrated && !isLoading && (fontsLoaded || fontError)) {
      SplashScreen.hideAsync();
    }
  }, [isHydrated, isLoading, fontsLoaded, fontError]);

  useEffect(() => {
    if (!isHydrated || isLoading || !accessToken) return;
    let cancelled = false;
    const init = async () => {
      try {
        cleanupStaleKeys();
        const rows = await api.get<OrgSummaryResponse[]>("/auth/my-organizations");
        if (cancelled) return;
        const orgs = rows.map(toOrgSummary);
        setOrgs(orgs);
        // The session token belongs to one gym; that gym must be the active
        // one, or every request would pair this token with another gym's id
        // (e.g. right after joining or creating a gym while signed in).
        const tokenOrgId = useAuthStore.getState().user?.org_id;
        const selectedId = useOrgStore.getState().activeOrg?.id;
        const selected = orgs.find((org) => org.id === tokenOrgId) ?? orgs.find((org) => org.id === selectedId) ?? orgs[0];
        if (selected) setActiveOrg(selected);
      } catch {
        // The app remains usable offline; organization data can load on retry.
      }
    };
    init();
    return () => { cancelled = true; };
  }, [isHydrated, isLoading, accessToken, setOrgs, setActiveOrg]);

  /**
   * Realtime + badge seeding. Once we have both a session and an active org,
   * fetch the server-side unread count (server is the source of truth) and
   * open the WebSocket so `notification.created` events bump the badge. On
   * logout or org switch, tear the socket down and reset the badge.
   */
  useEffect(() => {
    if (!accessToken || !activeOrgId) {
      stopRealtime();
      setUnreadCount(0);
      return;
    }
    restartRealtime();
    api.get<UnreadCountOut>("/notifications/unread-count").then(
      (r) => setUnreadCount(r.count),
      () => undefined,
    );
    return () => stopRealtime();
  }, [accessToken, activeOrgId, setUnreadCount]);

  /* Don't mount any text until the brand font is ready (the splash covers the
     wait). Android measures text once with whatever font is available and
     doesn't re-measure when the custom font arrives, so text laid out before
     load is clipped — "Sign in" rendered as "Sign". A load error falls back
     to the system font instead of blocking. */
  if (!fontsLoaded && !fontError) return null;

  return (
    <StripeProvider publishableKey={process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "pk_test_placeholder"}>
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: palette.background }}>
      <SafeAreaProvider>
        <HeroUINativeProvider>
          <ThemeProvider value={navTheme}>
            <BlurTargetProvider>
              <StatusBar style={isDark ? "light" : "dark"} />
              <Stack
                screenOptions={{
                  headerShown: false,
                  animation: "slide_from_right",
                  contentStyle: { backgroundColor: palette.background },
                }}
              >
                <Stack.Screen name="index" />
                <Stack.Screen name="intro" options={{ animation: "fade" }} />
                <Stack.Screen name="(auth)" />
                <Stack.Screen name="(member)" />
                <Stack.Screen name="(staff)" />
                <Stack.Screen name="(admin)" />
                <Stack.Screen name="gym-settings/rotate-code" options={{ animation: "slide_from_right" }} />
                <Stack.Screen name="gym-settings/stripe" options={{ animation: "slide_from_right" }} />
                <Stack.Screen name="gym-settings/revenue" options={{ animation: "slide_from_right" }} />
                <Stack.Screen name="notifications" options={{ animation: "slide_from_right" }} />
                <Stack.Screen name="assistant" options={{ animation: "none" }} />
                <Stack.Screen name="receipts-review" />
                <Stack.Screen name="more" options={{ presentation: "transparentModal", animation: "fade", animationDuration: 220 }} />
              </Stack>
              {/* Animated brand splash over the first screen; removes itself. */}
              <BrandSplash />
              <AssistantOverlay />
              <GymSwitcherHost />
              <SafepayCheckoutHost />
              <ThemeReveal />
            </BlurTargetProvider>
          </ThemeProvider>
        </HeroUINativeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
    </StripeProvider>
  );
}
