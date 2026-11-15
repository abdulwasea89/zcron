import React, { useState } from "react";
import { Image, Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";

import { AppScreen } from "@/components/app-screen";
import { SectionCard } from "@/components/section-card";
import { Alert, Button } from "@/components/ui";
import { useGet } from "@/hooks/use-api";
import { api, ApiError } from "@/lib/api";
import { money } from "@/lib/format";

type RenewalPlan = { plan_id: string; name: string; total: number; currency: string; is_current: boolean };
type ReceiptOut = { id: string; status: string; is_duplicate: boolean; member_message: string };

const MAX_BYTES = 10 * 1024 * 1024;

/**
 * "I paid at the gym": photograph the receipt or transfer screenshot. Staff
 * check it against their bank or cash drawer before the membership is renewed;
 * nothing is approved automatically.
 */
export default function Screen_upload_receipt() {
  const options = useGet<{ plans: RenewalPlan[] }>("/memberships/me/renewal");
  const [chosen, setChosen] = useState<string | null>(null);
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReceiptOut | null>(null);

  const plans = options.data?.plans ?? [];
  const planId = chosen ?? plans[0]?.plan_id ?? null;

  const pick = async (source: "camera" | "library") => {
    setError(null);
    const permission = source === "camera"
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError(source === "camera" ? "Allow camera access in Settings to take a photo." : "Allow photo access in Settings to choose a photo.");
      return;
    }
    const picker = source === "camera" ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    const res = await picker({
      mediaTypes: ["images"],
      quality: 0.8,
      // JPEG instead of HEIC, which the server cannot read.
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    });
    if (res.canceled || !res.assets[0]) return;
    const asset = res.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_BYTES) {
      setError("That photo is over 10 MB. Take a closer photo of just the receipt.");
      return;
    }
    setPhoto(asset);
  };

  const upload = async () => {
    if (!photo) return;
    setBusy(true); setError(null);
    try {
      const form = new FormData();
      const type = photo.mimeType && photo.mimeType !== "image/heic" ? photo.mimeType : "image/jpeg";
      const name = photo.fileName?.replace(/\.heic$/i, ".jpg") || `receipt.${type === "image/png" ? "png" : "jpg"}`;
      form.append("file", { uri: photo.uri, name, type } as unknown as Blob);
      if (planId) form.append("plan_id", planId);
      setResult(await api.upload<ReceiptOut>("/receipts/upload", form));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "The receipt couldn't be uploaded. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <AppScreen title="Receipt sent" showBackButton>
        <View className="gap-5">
          <Alert type="success" message={result.member_message} />
          {result.is_duplicate ? (
            <Alert type="warning" message="This looks like a receipt that was already uploaded. Your gym will check it." />
          ) : null}
          <Text type="body-sm" color="muted">
            Your gym checks the payment against their records, usually within a day. You get a notification when your membership is renewed.
          </Text>
          <Button onPress={() => router.replace("/(member)/dashboard")}>Back to home</Button>
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen title="Upload a receipt" subtitle="Paid at the front desk or by transfer?" showBackButton>
      <View className="gap-5">
        {error ? <Alert type="error" message={error} /> : null}

        <SectionCard title="1. What did you pay for?">
          {options.loading && !options.data ? (
            <Text type="body-sm" color="muted">Loading plans…</Text>
          ) : plans.length === 0 ? (
            <Text type="body-sm" color="muted">Your gym will match the receipt to your plan.</Text>
          ) : (
            <View className="gap-2">
              {plans.map((p) => {
                const selected = p.plan_id === planId;
                return (
                  <Pressable
                    key={p.plan_id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => setChosen(p.plan_id)}
                    className={`flex-row items-center justify-between rounded-xl border p-4 ${selected ? "border-accent bg-accent/10" : "border-border bg-surface"}`}
                  >
                    <Text type="body" weight="semibold" className="flex-1 pr-3 text-foreground">{p.name}</Text>
                    <Text type="body-sm" color="muted">{money(p.total, p.currency)}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </SectionCard>

        <SectionCard title="2. Add the receipt">
          <Text type="body-sm" color="muted" className="mb-3">
            Make sure the amount, date and gym name are easy to read. JPG or PNG, up to 10 MB.
          </Text>
          {photo ? (
            <View className="gap-3">
              <Image source={{ uri: photo.uri }} accessibilityLabel="Receipt photo" style={{ width: "100%", height: 260, borderRadius: 16 }} resizeMode="contain" />
              <Button variant="secondary" onPress={() => setPhoto(null)}>Choose a different photo</Button>
            </View>
          ) : (
            <View className="gap-2">
              <Button variant="secondary" onPress={() => void pick("camera")}>Take a photo</Button>
              <Button variant="secondary" onPress={() => void pick("library")}>Choose from photos</Button>
            </View>
          )}
        </SectionCard>

        <Button loading={busy} disabled={!photo} onPress={() => void upload()}>Send to my gym</Button>
      </View>
    </AppScreen>
  );
}
