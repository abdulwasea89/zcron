import React from "react";
import { View } from "react-native";
import { router, Stack } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Illustration } from "@/components/illustrations";
import { Text } from "@/components/ui/text";
import { Button } from "@/components/ui/button";
import { usePalette } from "@/hooks/use-palette";
import { fonts, space } from "@/lib/theme";

/** A link that leads nowhere: say so, and offer the way home. */
export default function NotFoundScreen() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ headerShown: false }} />
      <Illustration scene="ring" fadeTo={p.background} height={300} />
      <View style={{ paddingHorizontal: space.gutter + 4, paddingBottom: insets.bottom + 24 }} className="flex-1 justify-between">
        <View>
          <Text accessibilityRole="header" className="text-foreground" style={{ fontFamily: fonts.bold, fontSize: 26, lineHeight: 32 }}>This page doesn’t exist</Text>
          <Text type="body" className="mt-2 text-muted">The link may be old, or the page moved.</Text>
        </View>
        <Button onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}>Go back</Button>
      </View>
    </View>
  );
}
