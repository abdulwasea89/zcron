import React, { useState } from "react";
import { Pressable, Share, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";

import { Text } from "@/components/ui/text";
import { usePalette } from "@/hooks/use-palette";
import { fonts } from "@/lib/theme";

export interface MemberReferralOverview {
  enabled: boolean;
  code: string | null;
  organization_code: string;
  reward_description: string;
  reward_limit?: number | null;
  reward_limit_period?: "month" | "year" | null;
  rewards_left?: number | null;
  referrals: { id: string; referred_name: string | null; status: string }[];
  earned_rewards: { id: string; description: string; status: string }[];
}

/**
 * Invite friends — the gym's referral program as the owner set it up: the
 * reward, the member's own code (generated for them, not chosen), any limit
 * on rewards per month/year, and progress so far. Copy or share in one tap.
 */
export function InviteCard({ data, gymName }: { data: MemberReferralOverview; gymName: string }) {
  const p = usePalette();
  const [copied, setCopied] = useState(false);
  if (!data.enabled || !data.code) return null;

  const joined = data.referrals.filter((r) => r.status === "qualified").length;
  const pending = data.referrals.length - joined;
  const earned = data.earned_rewards.length;
  const limited = data.reward_limit && data.reward_limit_period;
  const capReached = limited && data.rewards_left === 0;
  const message = `Join me at ${gymName || "my gym"}! Use gym code ${data.organization_code} and my referral code ${data.code} when you sign up — we both get ${data.reward_description}.`;

  const copy = async () => {
    await Clipboard.setStringAsync(data.code ?? "");
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <View className="overflow-hidden rounded-2xl bg-surface" style={{ borderWidth: 1, borderColor: p.border }}>
      <View className="px-4 pb-4 pt-4">
        <View className="flex-row items-center gap-2.5">
          <View className="h-9 w-9 items-center justify-center rounded-full bg-surface-secondary">
            <Ionicons name="gift-outline" size={18} color={p.foreground} />
          </View>
          <View className="flex-1">
            <Text type="body-sm" weight="semibold" className="text-foreground">Invite friends</Text>
            <Text type="body-xs" className="text-muted">You both get {data.reward_description}</Text>
          </View>
        </View>

        {/* The member's code */}
        <View className="mt-4 flex-row items-center rounded-xl px-4 py-3" style={{ borderWidth: 1, borderStyle: "dashed", borderColor: p.separator }}>
          <View className="flex-1">
            <Text type="body-xs" className="text-muted">Your code</Text>
            <Text selectable style={{ fontFamily: fonts.bold, fontSize: 18, letterSpacing: 1.6 }} className="text-foreground">{data.code}</Text>
          </View>
          <Pressable onPress={copy} accessibilityRole="button" accessibilityLabel={copied ? "Code copied" : "Copy code"} hitSlop={8} className="h-9 flex-row items-center gap-1 rounded-full bg-surface-secondary px-3 active:opacity-70">
            <Ionicons name={copied ? "checkmark" : "copy-outline"} size={14} color={p.foreground} />
            <Text type="body-xs" weight="semibold" className="text-foreground">{copied ? "Copied" : "Copy"}</Text>
          </Pressable>
        </View>
        <Text type="body-xs" className="mt-2 text-muted">Friends enter it with gym code {data.organization_code} when they join.</Text>

        <Pressable onPress={() => void Share.share({ message })} accessibilityRole="button" className="mt-4 h-11 flex-row items-center justify-center gap-1.5 rounded-full active:opacity-80" style={{ backgroundColor: p.ink }}>
          <Ionicons name="share-outline" size={16} color={p.inkForeground} />
          <Text type="body-sm" weight="semibold" style={{ color: p.inkForeground }}>Share invite</Text>
        </Pressable>
      </View>

      {/* Progress + the owner's limit */}
      <View className="flex-row border-t border-border">
        {[
          { label: "Joined", value: joined },
          { label: "Pending", value: pending },
          { label: "Rewards", value: earned },
        ].map((st, i) => (
          <View key={st.label} className={`flex-1 items-center py-3 ${i > 0 ? "border-l border-border" : ""}`}>
            <Text type="body" weight="semibold" className="text-foreground">{st.value}</Text>
            <Text type="body-xs" className="text-muted">{st.label}</Text>
          </View>
        ))}
      </View>
      {limited ? (
        <View className="flex-row items-center gap-2 border-t border-border px-4 py-2.5">
          <Ionicons name="information-circle-outline" size={14} color={capReached ? p.warning : p.muted} />
          <Text type="body-xs" style={{ color: capReached ? p.warning : p.muted }} className="flex-1">
            {capReached
              ? `You've reached this ${data.reward_limit_period}'s limit of ${data.reward_limit} rewards. Friends who join still get theirs.`
              : `Up to ${data.reward_limit} rewards per ${data.reward_limit_period} · ${data.rewards_left} left`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
