import React, { useEffect, useId, useRef, useState } from "react";
import { BackHandler, Keyboard, Pressable, ScrollView, StyleSheet, View, useColorScheme, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  LinearTransition,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Portal } from "heroui-native";

import { useKeyboardHeight } from "@/hooks/use-keyboard";
import { getPalette } from "@/lib/theme";

const ENTER = { duration: 300, easing: Easing.bezier(0.2, 0, 0, 1) };
const EXIT = { duration: 220, easing: Easing.bezier(0.4, 0, 1, 1) };
const SNAP = { duration: 220, easing: Easing.bezier(0.2, 0, 0, 1) };

/**
 * A floating card sheet (the Shopify "+" sheet look): inset from the screen
 * edges, rounded all round, sized to its content, and sitting on top of the
 * keyboard while you type. Drag the handle down, tap outside or press back
 * to close. Its height animates smoothly when the content changes (e.g.
 * stepping from a form into a date picker), and long content scrolls inside.
 */
export function FloatingSheet({ open, onClose, children, label }: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Accessible name for the sheet. */
  label?: string;
}) {
  const [mounted, setMounted] = useState(open);
  const name = `floating-sheet-${useId()}`;
  // Keep showing the last content while the sheet slides away.
  const last = useRef(children);
  if (open) last.current = children;
  useEffect(() => { if (open) setMounted(true); }, [open]);
  if (!mounted) return null;
  // Rendered at the app root (above the dock and headers) through HeroUI's portal.
  return (
    <Portal name={name}>
      <Card open={open} onClose={onClose} onGone={() => setMounted(false)} label={label}>{last.current}</Card>
    </Portal>
  );
}

function Card({ open, onClose, onGone, children, label }: {
  open: boolean; onClose: () => void; onGone: () => void; children: React.ReactNode; label?: string;
}) {
  const isDark = useColorScheme() === "dark";
  const p = getPalette(isDark);
  const insets = useSafeAreaInsets();
  const { height: screenH } = useWindowDimensions();
  const reduce = useReducedMotion();
  const keyboard = useKeyboardHeight(); // mounted only while the sheet is

  const rest = insets.bottom + 8;
  const offset = useSharedValue(screenH);
  const dim = useSharedValue(0);

  useEffect(() => {
    if (open) {
      offset.value = withTiming(0, reduce ? { duration: 0 } : ENTER);
      dim.value = withTiming(1, reduce ? { duration: 0 } : ENTER);
    } else {
      Keyboard.dismiss();
      dim.value = withTiming(0, reduce ? { duration: 0 } : EXIT);
      offset.value = withTiming(screenH, reduce ? { duration: 0 } : EXIT, (f) => { if (f) runOnJS(onGone)(); });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { onClose(); return true; });
    return () => sub.remove();
  }, [open, onClose]);

  const pan = Gesture.Pan()
    .activeOffsetY(8)
    .onUpdate((e) => { offset.value = Math.max(0, e.translationY); })
    .onEnd((e) => {
      if (e.translationY > 90 || e.velocityY > 800) runOnJS(onClose)();
      else offset.value = withTiming(0, SNAP);
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.value - Math.max(0, keyboard.value + 8 - rest) }],
  }));
  const dimStyle = useAnimatedStyle(() => ({ opacity: dim.value * 0.4 }));

  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 1200 }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }, dimStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        accessibilityLabel={label}
        layout={reduce ? undefined : LinearTransition.duration(220).easing(Easing.bezier(0.2, 0, 0, 1))}
        className="absolute overflow-hidden rounded-[28px]"
        style={[{
          left: 12, right: 12, bottom: rest, maxHeight: screenH - insets.top - rest - 16,
          backgroundColor: isDark ? p.surface : p.background,
          borderWidth: isDark ? 1 : 0, borderColor: p.border,
          shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 8 }, elevation: 16,
        }, cardStyle]}
      >
        <GestureDetector gesture={pan}>
          <View className="items-center pb-2 pt-2.5" accessibilityLabel="Drag down to close">
            <View className="h-1 w-9 rounded-full" style={{ backgroundColor: p.separator }} />
          </View>
        </GestureDetector>
        <ScrollView bounces={false} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }}>
          {children}
        </ScrollView>
      </Animated.View>
    </View>
  );
}
