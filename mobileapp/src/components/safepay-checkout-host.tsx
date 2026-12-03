import { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView, type WebViewNavigation } from "react-native-webview";

import { Icon } from "@/components/icon";
import { usePalette } from "@/hooks/use-palette";
import { closeCheckout, isCheckoutReturn, subscribeCheckout } from "@/lib/safepay";

/**
 * Safepay's checkout page shown inside the app, in a full-screen sheet, instead
 * of the phone's browser. When Safepay sends the member back to our return
 * address the sheet closes and the caller asks the server what happened.
 * Mounted once in the root layout.
 */
export function SafepayCheckoutHost() {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const p = usePalette();
  const insets = useSafeAreaInsets();

  useEffect(() => subscribeCheckout((next) => { setUrl(next); setLoading(true); }), []);

  // Stop at our return address: never load it, just hand the result back.
  const intercept = (req: WebViewNavigation) => {
    if (!isCheckoutReturn(req.url)) return true;
    closeCheckout(req.url);
    return false;
  };

  return (
    <Modal visible={url !== null} animationType="slide" presentationStyle="fullScreen"
      onRequestClose={() => closeCheckout(null)} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: p.background, paddingTop: insets.top }}>
        <View style={{ height: 52, flexDirection: "row", alignItems: "center", paddingHorizontal: 8,
          borderBottomWidth: 1, borderBottomColor: p.border }}>
          <Pressable onPress={() => closeCheckout(null)} accessibilityRole="button" accessibilityLabel="Close payment"
            hitSlop={8} style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}>
            <Icon name="xmark" android="close" size={20} color={p.foreground} />
          </Pressable>
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ color: p.foreground, fontFamily: "PlusJakartaSans-SemiBold", fontSize: 16 }}>Secure payment</Text>
            <Text style={{ color: p.muted, fontFamily: "PlusJakartaSans-Regular", fontSize: 12 }}>Safepay</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>
        {url ? (
          <WebView
            source={{ uri: url }}
            onShouldStartLoadWithRequest={intercept}
            // Android also reports redirects here; iOS covers them above.
            onNavigationStateChange={(nav) => { if (Platform.OS === "android" && isCheckoutReturn(nav.url)) closeCheckout(nav.url); }}
            onLoadEnd={() => setLoading(false)}
            setSupportMultipleWindows={false}
            javaScriptEnabled
            domStorageEnabled
            sharedCookiesEnabled
            style={{ flex: 1, backgroundColor: p.background }}
          />
        ) : null}
        {loading ? (
          <View pointerEvents="none" style={{ position: "absolute", top: insets.top + 52, left: 0, right: 0, bottom: 0,
            alignItems: "center", justifyContent: "center", backgroundColor: p.background }}>
            <ActivityIndicator color={p.accent} />
          </View>
        ) : null}
      </View>
    </Modal>
  );
}
