import React, { useState } from "react";
import { Pressable, View, useColorScheme } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Line, Path, Rect, Stop } from "react-native-svg";
import { Text } from "@/components/ui/text";
import { getPalette } from "@/lib/theme";

/** Categorical colours for charts — brand purple first, then distinct hues readable in both themes. */
export const CHART_COLORS = ["#a376ed", "#5b9fed", "#ddb76d", "#70b5b5", "#f07676", "#83c79a"];

/**
 * Vertical bars for a time series, with optional ghost bars for the
 * comparison period behind each one. Values and labels are announced as a
 * single summary for screen readers.
 */
export function TrendBars({ points, height = 150, format }: {
  points: { label: string; value: number; previous?: number }[];
  height?: number;
  format: (n: number) => string;
}) {
  const p = getPalette(useColorScheme() === "dark");
  const max = Math.max(1, ...points.flatMap((pt) => [pt.value, pt.previous ?? 0]));
  const n = Math.max(points.length, 1);
  const summary = points.map((pt) => `${pt.label}: ${format(pt.value)}`).join(", ");
  return (
    <View accessible accessibilityLabel={`Revenue by period. ${summary}`}>
      <Svg width="100%" height={height} viewBox={`0 0 ${n * 40} ${height}`} preserveAspectRatio="none">
        {[0.25, 0.5, 0.75].map((f) => (
          <Rect key={f} x={0} y={height - height * f} width={n * 40} height={1} fill={p.border} />
        ))}
        {points.map((pt, i) => {
          const h = (pt.value / max) * (height - 6);
          const ph = ((pt.previous ?? 0) / max) * (height - 6);
          return (
            <React.Fragment key={`${pt.label}-${i}`}>
              {pt.previous ? <Rect x={i * 40 + 6} y={height - ph} width={28} height={ph} rx={5} fill={p.foreground} opacity={0.08} /> : null}
              <Rect x={i * 40 + 10} y={height - h} width={20} height={Math.max(h, 2)} rx={5} fill={i === points.length - 1 ? CHART_COLORS[0] : `${CHART_COLORS[0]}aa`} />
            </React.Fragment>
          );
        })}
      </Svg>
      <View className="mt-1.5 flex-row">
        {points.map((pt, i) => (
          <Text key={`${pt.label}-${i}`} type="body-xs" className="flex-1 text-center text-muted" numberOfLines={1}>{pt.label}</Text>
        ))}
      </View>
    </View>
  );
}

/** Donut of shares with a legend beside it (label, value, percent). */
export function Donut({ slices, format, size = 120 }: {
  slices: { label: string; value: number }[];
  format: (n: number) => string;
  size?: number;
}) {
  const p = getPalette(useColorScheme() === "dark");
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const stroke = 16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <View className="flex-row items-center gap-4" accessible accessibilityLabel={slices.map((s) => `${s.label} ${Math.round((s.value / total) * 100)}%`).join(", ")}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={p.surfaceTertiary} strokeWidth={stroke} fill="none" />
        {slices.map((s, i) => {
          const len = (s.value / total) * c;
          const el = (
            <Circle
              key={s.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={CHART_COLORS[i % CHART_COLORS.length]}
              strokeWidth={stroke}
              fill="none"
              strokeDasharray={`${Math.max(len - 2, 0)} ${c}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          );
          offset += len;
          return el;
        })}
      </Svg>
      <View className="min-w-0 flex-1 gap-2">
        {slices.map((s, i) => (
          <View key={s.label} className="flex-row items-center gap-2">
            <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
            <Text type="body-xs" className="flex-1 text-foreground" numberOfLines={1}>{s.label}</Text>
            <Text type="body-xs" weight="semibold" className="text-foreground">{format(s.value)}</Text>
            <Text type="body-xs" className="w-9 text-right text-muted">{Math.round((s.value / total) * 100)}%</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** One horizontal bar split into proportional segments, with a legend below. */
export function StackedBar({ segments }: { segments: { label: string; value: number; color: string }[] }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  return (
    <View accessible accessibilityLabel={segments.map((s) => `${s.label} ${s.value}`).join(", ")}>
      <View className="h-3 flex-row overflow-hidden rounded-full">
        {segments.filter((s) => s.value > 0).map((s) => (
          <View key={s.label} style={{ flex: s.value / total, backgroundColor: s.color }} />
        ))}
      </View>
      <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-2">
        {segments.map((s) => (
          <View key={s.label} className="flex-row items-center gap-1.5">
            <View className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
            <Text type="body-xs" className="text-muted">{s.label}</Text>
            <Text type="body-xs" weight="semibold" className="text-foreground">{s.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Smooth path through points (monotone-ish cubic), for line charts. */
function smoothPath(pts: { x: number; y: number }[]) {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const mx = (a.x + b.x) / 2;
    d += ` C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
  }
  return d;
}

/**
 * Line chart for a time series: the current period as a solid line with a
 * soft fill and a dot on the latest value, the previous period as a dashed
 * line behind it. Measures its own width.
 */
export function TrendLine({ points, height = 160, format, color = CHART_COLORS[0] }: {
  points: { label: string; value: number; previous?: number }[];
  height?: number;
  format: (n: number) => string;
  color?: string;
}) {
  const p = getPalette(useColorScheme() === "dark");
  const [width, setWidth] = useState(0);
  const pad = { top: 14, bottom: 6, side: 6 };
  const max = Math.max(1, ...points.flatMap((pt) => [pt.value, pt.previous ?? 0])) * 1.1;
  const n = points.length;
  const x = (i: number) => (n <= 1 ? width / 2 : pad.side + (i * (width - pad.side * 2)) / (n - 1));
  const y = (v: number) => pad.top + (1 - v / max) * (height - pad.top - pad.bottom);
  const cur = points.map((pt, i) => ({ x: x(i), y: y(pt.value) }));
  const prev = points.some((pt) => pt.previous) ? points.map((pt, i) => ({ x: x(i), y: y(pt.previous ?? 0) })) : [];
  const line = smoothPath(cur);
  const area = cur.length > 1 ? `${line} L ${cur[cur.length - 1].x} ${height} L ${cur[0].x} ${height} Z` : "";
  const last = cur[cur.length - 1];
  const summary = points.map((pt) => `${pt.label}: ${format(pt.value)}`).join(", ");

  return (
    <View accessible accessibilityLabel={`Trend. ${summary}`} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.22} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {[0.25, 0.5, 0.75].map((f) => (
            <Line key={f} x1={0} x2={width} y1={pad.top + f * (height - pad.top - pad.bottom)} y2={pad.top + f * (height - pad.top - pad.bottom)} stroke={p.border} strokeWidth={1} />
          ))}
          {prev.length ? <Path d={smoothPath(prev)} stroke={p.muted} strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="4 4" fill="none" /> : null}
          {area ? <Path d={area} fill="url(#trendFill)" /> : null}
          <Path d={line} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {last ? <Circle cx={last.x} cy={last.y} r={4.5} fill={color} stroke={p.surface} strokeWidth={2} /> : null}
        </Svg>
      ) : <View style={{ height }} />}
      <View className="mt-1.5 flex-row justify-between">
        {points.map((pt, i) => (
          <Text key={`${pt.label}-${i}`} type="body-xs" className="text-muted" numberOfLines={1}>{pt.label}</Text>
        ))}
      </View>
    </View>
  );
}

/**
 * A strip of columns (finance-app income chart). Tap a column to select it:
 * it turns solid and a value bubble with a pointer sits above it. A dashed
 * line marks the average. The latest column starts selected; labels thin out
 * so they never collide.
 */
export function ColumnStrip({ points, height = 170, format }: {
  points: { label: string; value: number }[];
  height?: number;
  format: (n: number) => string;
}) {
  const p = getPalette(useColorScheme() === "dark");
  const [width, setWidth] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const n = points.length;
  const selected = sel ?? n - 1;
  const max = Math.max(1, ...points.map((pt) => pt.value));
  const avg = n ? points.reduce((s, pt) => s + pt.value, 0) / n : 0;
  const top = 40; // room for the bubble
  const slot = n ? width / n : 0;
  const barW = Math.max(4, Math.min(22, slot * 0.58));
  const every = Math.max(1, Math.ceil(n / 7));
  const cur = points[selected];
  const barH = (v: number) => Math.max(6, (v / max) * (height - 6));
  const avgY = top + height - barH(avg);

  return (
    <View
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
      accessible
      accessibilityLabel={points.map((pt) => `${pt.label}: ${format(pt.value)}`).join(", ")}
    >
      <View style={{ height: height + top }}>
        {width > 0 && cur ? (
          <>
            {avg > 0 ? (
              <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: avgY, borderTopWidth: 1, borderStyle: "dashed", borderColor: p.separator }} />
            ) : null}
            {/* pointer (under the bubble), then the bubble — pinned to the edge
                it would overflow, so the pointer always sits beneath it */}
            <View pointerEvents="none" style={{ position: "absolute", top: 20, left: selected * slot + slot / 2 - 5, width: 10, height: 10, backgroundColor: p.ink, transform: [{ rotate: "45deg" }] }} />
            {(() => {
              const cx = selected * slot + slot / 2;
              const half = 50;
              const align = cx - half < 0 ? "flex-start" : cx + half > width ? "flex-end" : "center";
              const left = align === "flex-start" ? 0 : align === "flex-end" ? width - half * 2 : cx - half;
              return (
                <View pointerEvents="none" style={{ position: "absolute", top: 0, left, width: half * 2, alignItems: align }}>
                  <View className="rounded-full px-3 py-1.5" style={{ backgroundColor: p.ink }}>
                    <Text type="body-xs" weight="semibold" style={{ color: p.inkForeground }} numberOfLines={1}>{format(cur.value)}</Text>
                  </View>
                </View>
              );
            })()}
            {/* columns */}
            <View style={{ position: "absolute", top, left: 0, right: 0, height, flexDirection: "row", alignItems: "flex-end" }}>
              {points.map((pt, i) => {
                const on = i === selected;
                return (
                  <Pressable
                    key={`${pt.label}-${i}`}
                    onPress={() => setSel(i)}
                    accessibilityRole="button"
                    accessibilityLabel={`${pt.label}, ${format(pt.value)}`}
                    style={{ width: slot, height, alignItems: "center", justifyContent: "flex-end" }}
                  >
                    <View style={{ width: barW, height: barH(pt.value), borderRadius: Math.min(10, barW / 2), backgroundColor: on ? p.ink : p.foreground, opacity: on ? 1 : pt.value > 0 ? 0.12 : 0.06 }} />
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}
      </View>
      <View className="mt-2.5 flex-row">
        {points.map((pt, i) => {
          const on = i === selected;
          return (
            <Text
              key={`${pt.label}-l${i}`}
              type="body-xs"
              weight={on ? "semibold" : undefined}
              numberOfLines={1}
              style={{ width: slot, textAlign: "center", color: on ? p.foreground : p.muted }}
            >
              {i % every === 0 || on ? pt.label : ""}
            </Text>
          );
        })}
      </View>
    </View>
  );
}

/** Small sparkline for cards (no axes, no labels). */
export function Sparkline({ values, width = 120, height = 36, color = CHART_COLORS[0] }: { values: number[]; width?: number; height?: number; color?: string }) {
  if (values.length < 2) return null;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => ({ x: (i * width) / (values.length - 1), y: height - 3 - (v / max) * (height - 6) }));
  const line = smoothPath(pts);
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={0.35} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={`${line} L ${width} ${height} L 0 ${height} Z`} fill="url(#sparkFill)" />
      <Path d={line} stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" />
      <Circle cx={pts[pts.length - 1].x - 1} cy={pts[pts.length - 1].y} r={3} fill={color} />
    </Svg>
    </View>
  );
}
