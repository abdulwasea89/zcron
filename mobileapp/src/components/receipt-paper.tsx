import React, { useMemo, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeIn, SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Line, Polygon } from "react-native-svg";

import { Text } from "@/components/ui/text";
import { money } from "@/lib/format";
import type { ReceiptReviewItem } from "@/types/api";

const PAPER = "#fbf8f1";
const INK = "#2a2723";
const FADED = "#8a837a";
const MONO = Platform.select({ ios: "Menlo", android: "monospace", default: "ui-monospace, Menlo, monospace" });

/** Deterministic pseudo-random numbers so the paper grain doesn't shimmer on re-render. */
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Saw-tooth torn edge across the full width. */
function TornEdge({ width, flip }: { width: number; flip?: boolean }) {
  const tooth = 10;
  const n = Math.ceil(width / tooth);
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) pts.push(`${i * tooth},${i % 2 ? 0 : 7}`);
  pts.push(`${width},8`, `0,8`);
  return (
    <Svg width={width} height={8} style={flip ? { transform: [{ scaleY: -1 }] } : undefined}>
      <Polygon points={pts.join(" ")} fill={PAPER} />
    </Svg>
  );
}

/** Fibres and specks over the paper. Purely decorative. */
function Grain({ width, height, seed }: { width: number; height: number; seed: string }) {
  const marks = useMemo(() => {
    const rnd = seeded(seed);
    const specks = Array.from({ length: 140 }, () => ({ x: rnd() * width, y: rnd() * height, r: 0.4 + rnd() * 0.9, o: 0.05 + rnd() * 0.1 }));
    const fibres = Array.from({ length: 26 }, () => {
      const x = rnd() * width, y = rnd() * height, len = 8 + rnd() * 22, a = rnd() * Math.PI;
      return { x1: x, y1: y, x2: x + Math.cos(a) * len, y2: y + Math.sin(a) * len, o: 0.04 + rnd() * 0.06 };
    });
    return { specks, fibres };
  }, [width, height, seed]);
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      {marks.fibres.map((f, i) => <Line key={`f${i}`} x1={f.x1} y1={f.y1} x2={f.x2} y2={f.y2} stroke="#7a6a50" strokeWidth={0.6} opacity={f.o} />)}
      {marks.specks.map((s, i) => <Circle key={`s${i}`} cx={s.x} cy={s.y} r={s.r} fill="#5b4f3e" opacity={s.o} />)}
    </Svg>
  );
}

function Dashed() {
  return <Text style={{ fontFamily: MONO, fontSize: 11, color: FADED, letterSpacing: 1 }} numberOfLines={1} ellipsizeMode="clip">{"- ".repeat(80)}</Text>;
}

function Line2({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-4 py-0.5">
      <Text style={{ fontFamily: MONO, fontSize: 12, color: FADED }}>{label}</Text>
      <Text style={{ fontFamily: MONO, fontSize: 12, color: INK, flexShrink: 1, textAlign: "right" }}>{value}</Text>
    </View>
  );
}

/**
 * Full-screen receipt: what the AI read, typeset on a slip of paper with torn
 * edges and grain, plus the member's original photo. Actions hand back to the
 * review queue.
 */
export function ReceiptPaper({ item, currency, reasons, imageSource, onClose, onApprove, onReject }: {
  item: ReceiptReviewItem | null;
  currency: string;
  reasons: string[];
  imageSource: { uri: string; headers: Record<string, string> } | null;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const paperW = Math.min(width - 40, 380);
  const [paperH, setPaperH] = useState(520);
  const [photo, setPhoto] = useState(false);

  if (!item) return null;
  const conf = item.confidence_score;

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View entering={FadeIn.duration(180)} style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(8,8,8,0.94)" }]} />
      <View style={{ flex: 1, paddingTop: insets.top + 8 }}>
        <View className="flex-row items-center justify-between px-4 pb-2">
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close receipt" hitSlop={10} className="h-10 w-10 items-center justify-center active:opacity-50">
            <Ionicons name="close" size={24} color="#fff" />
          </Pressable>
          <View className="flex-row rounded-full p-1" style={{ backgroundColor: "rgba(255,255,255,0.12)" }}>
            {(["Receipt", "Photo"] as const).map((tab) => {
              const on = (tab === "Photo") === photo;
              return (
                <Pressable key={tab} onPress={() => setPhoto(tab === "Photo")} accessibilityRole="tab" accessibilityState={{ selected: on }} className="h-8 justify-center rounded-full px-4" style={on ? { backgroundColor: "#fff" } : undefined}>
                  <Text type="body-xs" weight="semibold" style={{ color: on ? "#111" : "#fff" }}>{tab}</Text>
                </Pressable>
              );
            })}
          </View>
          <View className="h-10 w-10" />
        </View>

        <ScrollView contentContainerStyle={{ alignItems: "center", paddingVertical: 16, paddingBottom: 24 }}>
          {photo ? (
            imageSource ? (
              <Animated.View entering={FadeIn.duration(200)} style={{ width: width - 32, height: Math.round((width - 32) * 1.35) }}>
                <Image source={imageSource} style={{ flex: 1, borderRadius: 12 }} contentFit="contain" accessibilityLabel="Original receipt photo" />
              </Animated.View>
            ) : <Text type="body-sm" style={{ color: "#fff" }}>No photo attached.</Text>
          ) : (
            <Animated.View entering={SlideInDown.springify().damping(18).mass(0.8)} style={{ width: paperW, shadowColor: "#000", shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 12, transform: [{ rotate: "-0.6deg" }] }}>
              <TornEdge width={paperW} flip />
              <View style={{ backgroundColor: PAPER, paddingHorizontal: 22, paddingVertical: 18 }} onLayout={(e) => setPaperH(e.nativeEvent.layout.height)}>
                <Grain width={paperW} height={paperH} seed={item.id} />
                <Text style={{ fontFamily: MONO, fontSize: 15, color: INK, textAlign: "center", fontWeight: "700", letterSpacing: 2 }} numberOfLines={2}>
                  {(item.extracted_payee || "Unknown payee").toUpperCase()}
                </Text>
                <Text style={{ fontFamily: MONO, fontSize: 11, color: FADED, textAlign: "center", marginTop: 4 }}>PAYMENT RECEIPT</Text>
                <View className="my-3"><Dashed /></View>
                <Line2 label="DATE" value={item.extracted_date || "—"} />
                <Line2 label="PAID BY" value={item.extracted_payer || "—"} />
                <Line2 label="REF" value={item.id.slice(0, 8).toUpperCase()} />
                <View className="my-3"><Dashed /></View>
                <View className="flex-row items-end justify-between">
                  <Text style={{ fontFamily: MONO, fontSize: 13, color: INK, fontWeight: "700" }}>TOTAL</Text>
                  <Text style={{ fontFamily: MONO, fontSize: 24, color: INK, fontWeight: "700" }}>
                    {item.extracted_amount != null ? money(item.extracted_amount, currency) : "—"}
                  </Text>
                </View>
                <View className="my-3"><Dashed /></View>
                <Text style={{ fontFamily: MONO, fontSize: 11, color: FADED }}>
                  AI CHECK {conf != null ? `· ${Math.round(conf)}% SURE` : ""}
                </Text>
                {reasons.length === 0 ? (
                  <Text style={{ fontFamily: MONO, fontSize: 12, color: "#1f7a4f", marginTop: 4 }}>✓ Nothing unusual found</Text>
                ) : reasons.map((r) => (
                  <Text key={r} style={{ fontFamily: MONO, fontSize: 12, color: "#9a5b12", marginTop: 4 }}>! {r}</Text>
                ))}
                <View className="mt-4 items-center">
                  <Text style={{ fontFamily: MONO, fontSize: 10, color: FADED, letterSpacing: 1 }}>* READ FROM THE MEMBER’S PHOTO *</Text>
                </View>
              </View>
              <TornEdge width={paperW} />
            </Animated.View>
          )}
        </ScrollView>

        <View className="flex-row gap-2 px-4" style={{ paddingBottom: insets.bottom + 12 }}>
          <Pressable onPress={onReject} accessibilityRole="button" className="h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-full active:opacity-80" style={{ backgroundColor: "#2a2a2a", borderWidth: 1, borderColor: "#3a3a3a" }}>
            <Ionicons name="close" size={16} color="#f07676" />
            <Text type="body-sm" weight="semibold" style={{ color: "#f07676" }}>Reject</Text>
          </Pressable>
          <Pressable onPress={onApprove} accessibilityRole="button" className="h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-full active:opacity-80" style={{ backgroundColor: "#fff" }}>
            <Ionicons name="checkmark" size={16} color="#111" />
            <Text type="body-sm" weight="semibold" style={{ color: "#111" }}>Approve</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
