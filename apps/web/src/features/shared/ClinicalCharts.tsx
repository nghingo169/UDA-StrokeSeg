import type { ReactNode } from "react";
import "./clinical-charts.css";

export function StatCard({
  label,
  value,
  children,
  className,
}: {
  label: string;
  value: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <strong>{value}</strong>
      <span>{label}</span>
      {children}
    </section>
  );
}
const tones = [
  "var(--ds-action-bg)",
  "var(--ds-status-warning)",
  "var(--ds-status-success)",
  "var(--ds-status-critical)",
  "var(--ds-text-secondary)",
];
export type Segment = { label: string; value: number; color?: string };
export function Donut({
  label,
  segments,
  center,
}: {
  label: string;
  segments: Segment[];
  center?: number;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  if (!total) return <p>No data available.</p>;
  return (
    <div className="clinical-donut">
      <svg viewBox="0 0 140 140" role="img" aria-label={label}>
        {segments.map(({ label, value, color }, i) => {
          const offset = segments.slice(0, i).reduce((sum, s) => sum + s.value, 0);
          return (
            <circle
              key={label}
              cx="70"
              cy="70"
              r="57"
              transform="rotate(-90 70 70)"
              fill="none"
              strokeWidth="16"
              pathLength={total}
              stroke={color ?? tones[i % tones.length]}
              strokeDasharray={value + " " + (total - value)}
              strokeDashoffset={-offset}
            />
          );
        })}
        <text x="70" y="69" fontSize="24" textAnchor="middle" fill="var(--ds-text)">
          {center ?? total}
        </text>
        <text x="70" y="87" fontSize="12" textAnchor="middle" fill="var(--ds-text-secondary)">
          {label}
        </text>
      </svg>
      <ul>
        {segments.map(({ label, value, color }, i) => (
          <li key={label}>
            <i style={{ background: color ?? tones[i % tones.length] }} />
            {label}
            <b>
              {value}
              {center != null ? "%" : ""}
            </b>
          </li>
        ))}
      </ul>
    </div>
  );
}
export type Sample = { label: string; first: number; second: number };
type ChartProps = { samples: Sample[]; label: string; legend: [string, string] };
function Chart({ samples, label, legend, line }: ChartProps & { line: boolean }) {
  if (!samples.length) return <p>No data available.</p>;
  const max = line
    ? 100
    : Math.max(4, Math.ceil(Math.max(...samples.flatMap((s) => [s.first, s.second])) / 4) * 4);
  const step = 420 / samples.length;
  const x = (i: number) => 42 + step * (i + 0.5);
  const y = (v: number) => 154 - (v * 144) / max;
  return (
    <div className="clinical-chart">
      <ul>
        {legend.map((l, i) => (
          <li key={l}>
            <i style={{ background: tones[i] }} />
            {l}
          </li>
        ))}
      </ul>
      <svg
        viewBox="0 0 470 182"
        role="img"
        aria-label={label}
        fill="var(--ds-text-secondary)"
        fontSize="12"
      >
        {[0, 1, 2, 3, 4].map((n) => (
          <g key={n}>
            <path d={"M42 " + y((n * max) / 4) + "h420"} stroke="var(--ds-divider)" />
            <text x="38" textAnchor="end" y={y((n * max) / 4) + 4}>
              {(n * max) / 4}
              {line ? "%" : ""}
            </text>
          </g>
        ))}
        {samples.map((s, i) => (
          <text key={i} x={x(i)} y="175" textAnchor="middle">
            {s.label}
          </text>
        ))}
        {(["first", "second"] as const).map((key, j) => (
          <g key={key} fill={tones[j]}>
            {line && (
              <polyline
                points={samples.map((s, i) => x(i) + "," + y(s[key])).join(" ")}
                fill="none"
                stroke={tones[j]}
                strokeWidth="2"
              />
            )}
            {samples.map((s, i) =>
              line ? (
                <circle key={i} cx={x(i)} cy={y(s[key])} r="3">
                  <title>
                    {legend[j]} {s[key]}%
                  </title>
                </circle>
              ) : (
                <rect
                  key={i}
                  x={x(i) + (j - 1) * step * 0.31}
                  y={y(s[key])}
                  width={step * 0.28}
                  height={154 - y(s[key])}
                  rx="2"
                >
                  <title>
                    {legend[j]} {s[key]}
                  </title>
                </rect>
              ),
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}
export const BarChart = (props: ChartProps) => <Chart {...props} line={false} />;
export const LineChart = (props: ChartProps) => <Chart {...props} line />;

export function KpiCard({label,value,note}:{label:string;value?:ReactNode;note?:string}){
 return <div className="it-box">
  <p>{label}</p>
  <div className="it-value">{value??"—"}</div>
  {note&&<span className="good">{note}</span>}
 </div>
}
