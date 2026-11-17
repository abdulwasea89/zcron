import React, { useState } from "react";
import { View } from "react-native";

import { FloatingSheet } from "@/components/floating-sheet";
import { Alert, Button, Input } from "@/components/ui";
import { Text } from "@/components/ui/text";

export const stripeDemoEnabled = process.env.EXPO_PUBLIC_STRIPE_DEMO === "true";

export function PreviewStripeSheet({ open, onClose, onComplete, kind }: {
  open: boolean;
  onClose: () => void;
  onComplete: () => void;
  kind: "payment" | "onboarding";
}) {
  const [details, setDetails] = useState("");
  const close = () => { setDetails(""); onClose(); };

  return (
    <FloatingSheet open={open} onClose={close} label="Stripe preview">
      <View className="gap-4">
        <Text type="body" weight="semibold">{kind === "payment" ? "Preview card payment" : "Preview Stripe setup"}</Text>
        <Alert type="warning" message="Simulation only. Do not enter real card, bank, or identity details." />
        <Input label="Fake test details" value={details} onChangeText={setDetails} placeholder="Enter any fake text" autoCapitalize="none" />
        <Text type="body-xs" color="muted">{kind === "payment" ? "No payment will be made and your membership will not change." : "No Stripe account will be created or connected."}</Text>
        <Button disabled={!details.trim()} onPress={() => { close(); onComplete(); }}>Complete simulation</Button>
        <Button variant="ghost" onPress={close}>Cancel</Button>
      </View>
    </FloatingSheet>
  );
}
