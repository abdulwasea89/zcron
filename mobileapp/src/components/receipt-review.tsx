import React, { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";

import { Text } from "@/components/ui/text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTitle } from "@/components/ui/sheet";
import { EmptyState } from "@/components/empty-state";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { api, ApiError, BASE_URL, PREFIX } from "@/lib/api";
import { money } from "@/lib/format";
import { elevation, fonts } from "@/lib/theme";
import { useAuthStore } from "@/stores/auth-store";
import { useOrgStore } from "@/stores/org-store";
import type { OrganizationOut, ReceiptReviewItem } from "@/types/api";

type Mode = { kind: "approve" | "reject" | "info"; item: ReceiptReviewItem } | null;

const REJECT_REASONS = ["Can't read the receipt", "Amount doesn't match a plan", "Duplicate receipt", "Not paid to this gym"];

/** "must match the current quote: USD 149.00" → 149 */
function quotedAmount(message: string): number | null {
  const m = message.match(/quote:\s*[A-Z]{3}\s*([\d,]+(?:\.\d{1,2})?)/);
  return m ? Number(m[1].replace(/,/g, "")) : null;
}

/** Plain-language reasons for the AI pipeline's flag codes (backend ocr.py + receipt_pipeline.py). */
const FLAG_REASONS: Record<string, string> = {
  no_text_detected: "The photo has no readable text — it may be blurry or too dark.",
  amount_not_detected: "The AI couldn't find the amount paid on the receipt.",
  date_not_detected: "The AI couldn't find a payment date on the receipt.",
  amount_no_plan_match: "The amount doesn't match the price of any of your plans.",
  amount_mismatch: "The amount doesn't match the price of any of your plans.",
  payee_mismatch: "The receipt is made out to a different business name than your gym.",
  payee_not_detected: "The AI couldn't find your gym's name on the receipt.",
  payee_name_unclear: "Your gym's name on the receipt is unclear.",
  date_out_of_window: "The payment date is outside the period this receipt can cover.",
  duplicate_receipt: "This looks like a receipt that was uploaded before.",
  possible_duplicate: "This looks like a receipt that was uploaded before.",
};
/** Procedural codes on every receipt — handled by the approve sheet's confirmation, not shown as problems. */
const PROCEDURAL = new Set(["manual_settlement_verification_required", "staff_must_confirm_settlement"]);

function reasonsFor(item: ReceiptReviewItem): string[] {
  const out = new Set<string>();
  for (const f of item.flags ?? []) {
    if (PROCEDURAL.has(f)) continue;
    out.add(FLAG_REASONS[f] ?? f.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) + ".");
  }
  if (item.is_duplicate) out.add(FLAG_REASONS.duplicate_receipt);
  if (item.confidence_score != null && item.confidence_score < 70) out.add(`The AI is only ${Math.round(item.confidence_score)}% sure it read this receipt correctly — check the photo.`);
  return [...out];
}

/**
 * The receipt review queue — staff tab and the owner/manager screen share it.
 *
 * Approving money needs two confirmations the backend insists on (anti-fraud):
 * that the funds actually arrived, and the amount that arrived. Approve opens a
 * sheet for exactly that, pre-filled from the AI's reading; if the amount is
 * off, the backend's quoted figure is offered in one tap. Reject asks for a
 * reason the member will see. Errors show inside the sheet, next to the action.
 */
export function ReceiptReviewQueue() {
  const p = usePalette();
  const org = useGet<OrganizationOut>("/organizations/me", ["receipt.processed", "payment.recorded"]);
  const queue = useGet<ReceiptReviewItem[]>("/receipts/review-queue", ["receipt.processed"]);
  const token = useAuthStore((s) => s.accessToken);
  const orgId = useOrgStore((s) => s.activeOrg?.id);
  const currency = org.data?.currency || "USD";

  const [mode, setMode] = useState<Mode>(null);
  const [amount, setAmount] = useState("");
  const [settled, setSettled] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggested, setSuggested] = useState<number | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [imageFor, setImageFor] = useState<string | null>(null);

  const open = (kind: "approve" | "reject" | "info", item: ReceiptReviewItem) => {
    setMode({ kind, item });
    setAmount(item.extracted_amount != null ? item.extracted_amount.toFixed(2) : "");
    setSettled(false);
    setReason("");
    setError(null);
    setSuggested(null);
  };

  const submit = async () => {
    if (!mode) return;
    const { kind, item } = mode;
    setBusy(true);
    setError(null);
    try {
      const body =
        kind === "approve"
          ? { action: "approve", settlement_confirmed: true, verified_amount: Number(amount) }
          : { action: kind === "reject" ? "reject" : "request_info", reason: reason.trim() || null };
      await api.post(`/receipts/${item.id}/review`, body, { idempotent: true });
      setMode(null);
      setDone(kind === "approve" ? "Receipt approved — membership activated." : kind === "reject" ? "Receipt rejected — the member was told why." : "Asked the member for more information.");
      queue.refetch();
    } catch (e) {
      const message = e instanceof ApiError ? e.message : "Couldn't update this receipt. Try again.";
      setError(message);
      setSuggested(quotedAmount(message));
    } finally {
      setBusy(false);
    }
  };

  const items = queue.data ?? [];
  const amountValid = /^\d+(\.\d{1,2})?$/.test(amount) && Number(amount) > 0;
  const canSubmit = mode?.kind === "approve" ? settled && amountValid : mode?.kind === "reject" ? reason.trim().length > 0 : true;

  if (queue.loading && !queue.data) return <DashboardSkeleton />;
  if (queue.error) return <DashboardError message={queue.error} onRetry={() => { queue.refetch(); org.refetch(); }} />;

  return (
    <View>
      {done ? (
        <Pressable onPress={() => setDone(null)} accessibilityRole="button" accessibilityHint="Dismiss" className="mb-4 flex-row items-center gap-2 rounded-2xl px-4 py-3" style={{ backgroundColor: p.surface, borderWidth: 1, borderColor: p.border }}>
          <Ionicons name="checkmark-circle" size={18} color={p.success} />
          <Text type="body-sm" weight="medium" className="flex-1 text-foreground">{done}</Text>
          <Ionicons name="close" size={16} color={p.muted} />
        </Pressable>
      ) : null}

      {items.length === 0 ? (
        <EmptyState title="All caught up" message="Receipts members upload for cash or transfer payments will appear here." icon="doc.text" />
      ) : (
        <View className="gap-3">
          <Text type="body-sm" className="text-muted">{items.length} waiting · tap a receipt to see the photo</Text>
          {items.map((item) => {
            const conf = item.confidence_score;
            const reasons = reasonsFor(item);
            const flagged = reasons.length > 0;
            return (
              <View key={item.id} className="overflow-hidden rounded-2xl bg-surface" style={elevation.card}>
                <Pressable onPress={() => setImageFor(imageFor === item.id ? null : item.id)} accessibilityRole="button" accessibilityLabel={`${item.extracted_payer ?? "Receipt"}, ${item.extracted_amount != null ? money(item.extracted_amount, currency) : "amount unknown"}`} accessibilityHint="Shows the receipt photo" className="p-4 active:opacity-80">
                  <View className="flex-row items-start justify-between gap-3">
                    <View className="min-w-0 flex-1">
                      <Text type="body" weight="semibold" className="text-foreground" numberOfLines={1}>{item.extracted_payer || "Unknown payer"}</Text>
                      <Text type="body-xs" className="mt-0.5 text-muted">{item.extracted_date || "No date"} · to {item.extracted_payee || "unknown payee"}</Text>
                    </View>
                    <Text style={{ fontFamily: fonts.semibold, fontSize: 17 }} className="text-foreground">
                      {item.extracted_amount != null ? money(item.extracted_amount, currency) : "—"}
                    </Text>
                  </View>
                  <View className="mt-3 flex-row items-center gap-1.5">
                    <Badge tone={flagged ? "warning" : "success"} dot label={flagged ? "Needs a closer look" : "Looks good"} />
                    {conf != null ? <Text type="body-xs" className="text-muted">AI {Math.round(conf)}% sure</Text> : null}
                  </View>
                  {flagged ? (
                    <View className="mt-3 gap-1.5 rounded-xl p-3" style={{ backgroundColor: p.surfaceSecondary }}>
                      <Text type="body-xs" weight="semibold" className="text-foreground">Why it’s flagged</Text>
                      {reasons.map((reason) => (
                        <View key={reason} className="flex-row items-start gap-2">
                          <Ionicons name="alert-circle-outline" size={14} color={p.warning} style={{ marginTop: 1 }} />
                          <Text type="body-xs" className="flex-1 text-muted">{reason}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                  {imageFor === item.id ? (
                    <Image
                      source={{ uri: `${BASE_URL}${PREFIX}/receipts/${item.id}/image`, headers: { Authorization: `Bearer ${token ?? ""}`, "X-Organization-Id": orgId ?? "" } }}
                      style={{ height: 220, width: "100%", borderRadius: 14, marginTop: 12, backgroundColor: p.surfaceSecondary }}
                      contentFit="contain"
                      accessibilityLabel="Receipt photo"
                    />
                  ) : null}
                </Pressable>
                <View className="flex-row gap-2 border-t border-border px-3 py-2.5">
                  <Button className="flex-1" onPress={() => open("approve", item)}>Approve</Button>
                  <Button className="flex-1" variant="secondary" onPress={() => open("reject", item)}>Reject</Button>
                  <Pressable onPress={() => open("info", item)} accessibilityRole="button" accessibilityLabel="Ask for more info" className="shrink-0 items-center justify-center rounded-full bg-surface-secondary active:opacity-70" style={{ width: 46, height: 46 }}>
                    <Ionicons name="chatbubble-ellipses-outline" size={18} color={p.foreground} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}

      <Sheet isOpen={mode !== null} onOpenChange={(o) => { if (!o && !busy) setMode(null); }}>
        {mode ? (
          <View className="gap-4">
            <SheetTitle>
              {mode.kind === "approve" ? "Approve this payment" : mode.kind === "reject" ? "Reject this receipt" : "Ask for more info"}
            </SheetTitle>
            <Text type="body-sm" className="-mt-2 text-muted">
              {mode.item.extracted_payer ?? "Member"} · {mode.item.extracted_amount != null ? money(mode.item.extracted_amount, currency) : "amount unknown"}
            </Text>

            {mode.kind === "approve" ? (
              <>
                <View>
                  <Text type="body-sm" weight="semibold" className="mb-1.5 text-foreground">Amount received ({currency})</Text>
                  <TextInput
                    value={amount}
                    onChangeText={(t) => { setAmount(t.replace(/[^\d.]/g, "")); setError(null); }}
                    keyboardType="decimal-pad"
                    accessibilityLabel="Amount received"
                    maxFontSizeMultiplier={1.25}
                    className="min-h-[48px] rounded-xl px-4 text-foreground"
                    style={{ fontFamily: fonts.semibold, fontSize: 17, borderWidth: 1, borderColor: amountValid || !amount ? p.border : p.danger, backgroundColor: p.surface }}
                  />
                </View>
                <Pressable onPress={() => setSettled((v) => !v)} accessibilityRole="checkbox" accessibilityState={{ checked: settled }} className="flex-row items-start gap-3 rounded-xl p-3 active:opacity-80" style={{ backgroundColor: p.surfaceSecondary }}>
                  <View className="mt-0.5 h-5 w-5 items-center justify-center rounded-md" style={{ backgroundColor: settled ? p.ink : "transparent", borderWidth: settled ? 0 : 1.5, borderColor: p.separator }}>
                    {settled ? <Ionicons name="checkmark" size={14} color={p.inkForeground} /> : null}
                  </View>
                  <Text type="body-sm" className="flex-1 text-foreground">I confirm this money arrived — in the bank, wallet or cash drawer.</Text>
                </Pressable>
              </>
            ) : (
              <>
                {mode.kind === "reject" ? (
                  <View className="flex-row flex-wrap gap-2">
                    {REJECT_REASONS.map((r) => (
                      <Pressable key={r} onPress={() => setReason(r)} accessibilityRole="button" accessibilityState={{ selected: reason === r }} className="rounded-full px-3 py-2 active:opacity-80" style={{ backgroundColor: reason === r ? p.ink : p.surfaceSecondary }}>
                        <Text type="body-xs" weight="medium" style={{ color: reason === r ? p.inkForeground : p.foreground }}>{r}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
                <TextInput
                  value={reason}
                  onChangeText={setReason}
                  placeholder={mode.kind === "reject" ? "Or write a reason the member will see" : "What do you need from the member?"}
                  placeholderTextColor={p.placeholder}
                  multiline
                  accessibilityLabel="Message to the member"
                  maxFontSizeMultiplier={1.25}
                  className="min-h-[72px] rounded-xl px-4 py-3 text-foreground"
                  style={{ fontFamily: fonts.regular, fontSize: 15, borderWidth: 1, borderColor: p.border, backgroundColor: p.surface, textAlignVertical: "top" }}
                />
              </>
            )}

            {error ? (
              <View className="gap-2 rounded-xl p-3" style={{ backgroundColor: p.surfaceSecondary }}>
                <View className="flex-row items-start gap-2">
                  <Ionicons name="alert-circle" size={16} color={p.danger} />
                  <Text type="body-sm" accessibilityLiveRegion="polite" className="flex-1 text-foreground">{error}</Text>
                </View>
                {suggested != null && mode.kind === "approve" ? (
                  <Pressable onPress={() => { setAmount(suggested.toFixed(2)); setError(null); }} accessibilityRole="button" className="self-start rounded-full px-3 py-1.5 active:opacity-80" style={{ backgroundColor: p.ink }}>
                    <Text type="body-xs" weight="semibold" style={{ color: p.inkForeground }}>Use {money(suggested, currency)}</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            <View className="flex-row gap-2">
              <Button className="flex-1" variant="secondary" disabled={busy} onPress={() => setMode(null)}>Cancel</Button>
              <Button className="flex-1" variant={mode.kind === "reject" ? "danger" : "primary"} loading={busy} disabled={!canSubmit} onPress={submit}>
                {mode.kind === "approve" ? "Approve" : mode.kind === "reject" ? "Reject" : "Send"}
              </Button>
            </View>
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}
