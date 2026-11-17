import React, { useRef, useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from "react-native";
import { CameraView } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/text";

export type CapturedPhoto = { uri: string; width: number; height: number };

/**
 * Full-screen camera that runs inside the app. Opening the phone's camera app
 * sends ours to the background, where Android may kill it (Expo Go especially)
 * and the app restarts. Staying in the foreground avoids that.
 */
export function ReceiptCamera({ visible, onClose, onCapture }: {
  visible: boolean;
  onClose: () => void;
  onCapture: (photo: CapturedPhoto) => void;
}) {
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  const shoot = async () => {
    if (!camera.current || busy) return;
    setBusy(true); setFailed(null);
    try {
      const shot = await camera.current.takePictureAsync({ quality: 0.7, skipProcessing: false });
      if (shot?.uri) onCapture({ uri: shot.uri, width: shot.width, height: shot.height });
    } catch {
      setFailed("Couldn't take the photo. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        {visible ? (
          <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" onCameraReady={() => setReady(true)} />
        ) : null}

        <View style={[styles.top, { paddingTop: insets.top + 12 }]}>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close camera" hitSlop={10} style={styles.round}>
            <Ionicons name="close" size={22} color="#fff" />
          </Pressable>
          <Text type="body-sm" weight="semibold" style={{ color: "#fff" }}>Fit the whole receipt in the frame</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={[styles.bottom, { paddingBottom: insets.bottom + 28 }]}>
          {failed ? <Text type="body-sm" style={{ color: "#fff", marginBottom: 14 }}>{failed}</Text> : null}
          <Pressable
            onPress={() => void shoot()}
            disabled={!ready || busy}
            accessibilityRole="button"
            accessibilityLabel="Take photo"
            style={[styles.shutter, { opacity: ready ? 1 : 0.5 }]}
          >
            {busy ? <ActivityIndicator color="#111" /> : <View style={styles.shutterInner} />}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },
  top: { position: "absolute", left: 0, right: 0, top: 0, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.45)" },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center" },
  shutter: { width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: "#fff", alignItems: "center", justifyContent: "center" },
  shutterInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: "#fff" },
});
