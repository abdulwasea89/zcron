"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartContainer } from "@/components/ui/chart";

export type PaymentTrendPoint = { date: string; label: string; axisLabel: string; count: number };

function PaymentTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: PaymentTrendPoint; value: number }>;
}) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="dash-chart-tooltip">
      <strong>{point.label}</strong>
      <span className="dash-meta">
        {point.count} {point.count === 1 ? "payment" : "payments"}
      </span>
    </div>
  );
}

export function PaymentTrendChart({ data }: { data: PaymentTrendPoint[] }) {
  const [days, setDays] = useState(14);
  const visible = data.slice(-days);
  const total = visible.reduce((sum, day) => sum + day.count, 0);
  const isEmpty = total === 0;
  const dateFrom = visible[0]?.label;
  const dateTo = visible[visible.length - 1]?.label;

  return (
    <div>
      <div className="dash-chart-meta-row">
        <div className="dash-chart-count" aria-live="polite">
          <span className="dash-chart-count-num">{total}</span>
          <span className="dash-meta">successful {total === 1 ? "payment" : "payments"}</span>
        </div>
        <div className="dash-chart-range" role="group" aria-label="Payment date range">
          {[7, 14].map((range) => (
            <button
              key={range}
              type="button"
              aria-pressed={days === range}
              onClick={() => setDays(range)}
            >
              {range} days
            </button>
          ))}
        </div>
      </div>

      <div
        className="dash-chart"
        role="img"
        aria-label={isEmpty ? `No payments in the last ${days} days` : `Successful payments over the last ${days} days: ${visible
          .map((day) => `${day.label}, ${day.count}`)
          .join("; ")}`}
      >
        <ChartContainer config={{ count: { label: "Payments", color: "var(--chart-1)" } }} className="absolute inset-0 h-full w-full aspect-auto">
          <AreaChart data={visible} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="payment-trend-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.28} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              minTickGap={24}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            />
            <YAxis
              width={34}
              allowDecimals={false}
              domain={isEmpty ? [0, 1] : [0, "auto"]}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            />
            {!isEmpty && (
              <>
                <Tooltip
                  cursor={{ stroke: "color-mix(in srgb, var(--foreground) 22%, transparent)", strokeWidth: 1 }}
                  content={<PaymentTooltip />}
                />
                <Area
                  dataKey="count"
                  type="monotone"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  fill="url(#payment-trend-fill)"
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)", fill: "var(--chart-1)" }}
                  isAnimationActive={false}
                />
              </>
            )}
          </AreaChart>
        </ChartContainer>
        {isEmpty && (
          <div className="dash-chart-empty" aria-hidden="true">
            <span>No payments in this period</span>
          </div>
        )}
      </div>

      {dateFrom && dateTo && (
        <p className="dash-meta dash-chart-footer">{dateFrom} — {dateTo}</p>
      )}
    </div>
  );
}
