import React, { useEffect, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Text } from "@/components/ui/text";
import { TitleCompact } from "@/components/ui/typography";
import { FlowProgress } from "@/components/auth/flow-progress";
import { usePalette } from "@/hooks/use-palette";
import { space } from "@/lib/theme";
import type { FlowPosition } from "@/lib/flow";

interface AuthScreenProps {
  title: string;
  subtitle?: string;
  description?: string;
  back?: boolean;
  onBack?: () => void;
  progress?: FlowPosition | null;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** Hide the footer while the keyboard is open (it shouldn't ride on top of it). */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const showEvt = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvt = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const a = Keyboard.addListener(showEvt, () => setOpen(true));
    const b = Keyboard.addListener(hideEvt, () => setOpen(false));
    return () => { a.remove(); b.remove(); };
  }, []);
  return open;
}

/**
 * Frame for every sign-in and sign-up step: a bare back arrow and the title on
 * one row, supporting copy, the step rail for multi-step flows, the form, and
 * the primary action at the bottom. While typing, the bottom action steps
 * aside (the keyboard's Go / Next key submits) instead of riding on top of the
 * keyboard; it comes back when the keyboard closes.
 */
export function AuthScreen({ title, subtitle, description, back, onBack, progress, footer, children }: AuthScreenProps) {
  const insets = useSafeAreaInsets();
  const p = usePalette();
  const keyboardOpen = useKeyboardOpen();
  const sub = subtitle ?? description;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: space.gutter, paddingTop: Math.max(insets.top, 16) + 6, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View className="min-h-10 flex-row items-center gap-2">
          {back ? (
            <Pressable onPress={onBack ?? (() => (router.canGoBack?.() ? router.back() : router.replace("/")))} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={10} className="-ml-1 h-10 w-8 items-center justify-center active:opacity-50">
              <Ionicons name="arrow-back" size={22} color={p.foreground} />
            </Pressable>
          ) : null}
          <TitleCompact accessibilityRole="header" className="min-w-0 flex-1 text-foreground">{title}</TitleCompact>
        </View>
        {sub ? <Text type="body-sm" className="mt-2 text-muted">{sub}</Text> : null}
        {progress ? <View className="mt-5"><FlowProgress position={progress} /></View> : null}
        <View className="mt-6">{children}</View>
      </ScrollView>
      {footer && !keyboardOpen ? <View className="bg-background pt-3" style={{ paddingHorizontal: space.gutter, paddingBottom: Math.max(insets.bottom, 16) }}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}
