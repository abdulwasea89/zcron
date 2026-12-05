import type { ReactNode } from "react";

export type Unit = "$" | "%" | "n" | "min";
export type ChartSpec =
  | { kind: "bars"; title: string; unit: Unit; rows: { label: string; value: number }[]; caption?: string }
  | { kind: "stacked"; title: string; unit: Unit; series: string[]; rows: { label: string; values: number[] }[]; caption?: string }
  | { kind: "line"; title: string; unit: Unit; x: string[]; series: { name: string; values: number[] }[]; caption?: string }
  | { kind: "diverging"; title: string; unit: Unit; rows: { label: string; value: number }[]; caption?: string };

const fmt = (v: number, unit: Unit) => {
  const n = Math.abs(v);
  const body = n >= 1000 ? n.toLocaleString("en-US", { maximumFractionDigits: 0 }) : String(Math.round(n * 10) / 10);
  const sign = v < 0 ? "−" : "";
  return unit === "$" ? `${sign}$${body}` : unit === "%" ? `${sign}${body}%` : unit === "min" ? `${sign}${body} min` : `${sign}${body}`;
};
const color = (i: number) => `var(--s${(i % 4) + 1})`;

function Frame({ spec, children, legend, data }: { spec: ChartSpec; children: ReactNode; legend?: string[]; data: { head: string[]; rows: string[][] } }) {
  return (
    <figure className="chart">
      <figcaption className="chart-title">{spec.title}</figcaption>
      {legend && legend.length > 1 && (
        <ul className="chart-legend" aria-hidden="true">
          {legend.map((l, i) => <li key={l}><i style={{ background: color(i) }} />{l}</li>)}
        </ul>
      )}
      <div className="chart-plot">{children}</div>
      <table className="sr-only">
        <caption>{spec.title}</caption>
        <thead><tr>{data.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{data.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
      {spec.caption && <p className="chart-note">{spec.caption}</p>}
    </figure>
  );
}

export function Chart({ spec }: { spec: ChartSpec }) {
  if (spec.kind === "bars") {
    const max = Math.max(...spec.rows.map((r) => r.value));
    return (
      <Frame spec={spec} data={{ head: ["Item", "Value"], rows: spec.rows.map((r) => [r.label, fmt(r.value, spec.unit)]) }}>
        {spec.rows.map((r) => (
          <div key={r.label} className="chart-row" title={`${r.label}: ${fmt(r.value, spec.unit)}`}>
            <span className="chart-label">{r.label}</span>
            <span className="chart-track" aria-hidden="true"><i style={{ width: `${(r.value / max) * 100}%`, background: "var(--s1)" }} /></span>
            <span className="chart-value">{fmt(r.value, spec.unit)}</span>
          </div>
        ))}
      </Frame>
    );
  }

  if (spec.kind === "stacked") {
    const totals = spec.rows.map((r) => r.values.reduce((a, b) => a + b, 0));
    const max = Math.max(...totals);
    return (
      <Frame spec={spec} legend={spec.series} data={{ head: ["Item", ...spec.series, "Total"], rows: spec.rows.map((r, i) => [r.label, ...r.values.map((v) => fmt(v, spec.unit)), fmt(totals[i], spec.unit)]) }}>
        {spec.rows.map((r, ri) => (
          <div key={r.label} className="chart-row">
            <span className="chart-label">{r.label}</span>
            <span className="chart-track chart-stack" aria-hidden="true" style={{ width: `${(totals[ri] / max) * 100}%` }}>
              {r.values.map((v, i) => (
                <i key={i} style={{ flexGrow: v, background: color(i) }} title={`${r.label} · ${spec.series[i]}: ${fmt(v, spec.unit)}`} />
              ))}
            </span>
            <span className="chart-value">{fmt(totals[ri], spec.unit)}</span>
          </div>
        ))}
        <div className="chart-segvals" aria-hidden="true">
          {spec.series.map((s, i) => <span key={s}><i style={{ background: color(i) }} />{s}: {spec.rows.map((r) => fmt(r.values[i], spec.unit)).join(" / ")}</span>)}
        </div>
      </Frame>
    );
  }

  if (spec.kind === "diverging") {
    const max = Math.max(...spec.rows.map((r) => Math.abs(r.value)));
    const net = spec.rows.reduce((a, r) => a + r.value, 0);
    return (
      <Frame spec={spec} data={{ head: ["Item", "Change"], rows: [...spec.rows.map((r) => [r.label, fmt(r.value, spec.unit)]), ["Net", fmt(net, spec.unit)]] }}>
        {spec.rows.map((r) => (
          <div key={r.label} className="chart-row chart-div" title={`${r.label}: ${fmt(r.value, spec.unit)}`}>
            <span className="chart-label">{r.label}</span>
            <span className="chart-track" aria-hidden="true">
              <b />
              <i style={{ width: `${(Math.abs(r.value) / max) * 50}%`, [r.value >= 0 ? "left" : "right"]: "50%", background: r.value >= 0 ? "var(--s1)" : "var(--s2)" }} />
            </span>
            <span className="chart-value">{r.value > 0 ? "+" : ""}{fmt(r.value, spec.unit)}</span>
          </div>
        ))}
        <div className="chart-row chart-net"><span className="chart-label">Net</span><span /><span className="chart-value">{net > 0 ? "+" : ""}{fmt(net, spec.unit)}</span></div>
      </Frame>
    );
  }

  // line
  const W = 640, H = 260, L = 52, R = 20, T = 16, B = 34;
  const all = spec.series.flatMap((s) => s.values);
  const top = niceMax(Math.max(...all));
  const px = (i: number) => L + (i / (spec.x.length - 1)) * (W - L - R);
  const py = (v: number) => T + (1 - v / top) * (H - T - B);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * top);
  const step = Math.ceil(spec.x.length / 7);
  return (
    <Frame spec={spec} legend={spec.series.map((s) => s.name)} data={{ head: ["", ...spec.series.map((s) => s.name)], rows: spec.x.map((x, i) => [x, ...spec.series.map((s) => fmt(s.values[i], spec.unit))]) }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" aria-hidden="true">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={py(t)} y2={py(t)} className="chart-grid" />
            <text x={L - 8} y={py(t) + 4} textAnchor="end" className="chart-axis">{fmt(t, spec.unit)}</text>
          </g>
        ))}
        {spec.x.map((x, i) => (i % step === 0 || i === spec.x.length - 1) && <text key={x} x={px(i)} y={H - 10} textAnchor="middle" className="chart-axis">{x}</text>)}
        {spec.series.map((s, si) => (
          <g key={s.name}>
            <polyline fill="none" stroke={color(si)} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" points={s.values.map((v, i) => `${px(i)},${py(v)}`).join(" ")} />
            {s.values.map((v, i) => (i === s.values.length - 1) && (
              <g key={i}>
                <circle cx={px(i)} cy={py(v)} r="4" fill={color(si)} className="chart-dot" />
                <text x={px(i) - 8} y={py(v) - 10} textAnchor="end" className="chart-end">{fmt(v, spec.unit)}</text>
              </g>
            ))}
          </g>
        ))}
      </svg>
    </Frame>
  );
}

function niceMax(v: number) {
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  const steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  return (steps.find((x) => n <= x) ?? 10) * p;
}
