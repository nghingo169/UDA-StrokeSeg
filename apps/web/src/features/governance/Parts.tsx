import { StatusChip } from "../shared/StatusChip";
import type { ReactNode } from "react";
import { initials } from "./department";
import { PersonRow } from "../shared/ClinicalFeedback";
export { PageHeader as Heading } from "../shared/ClinicalFeedback";
export function Person({name,detail}:{name:string;detail?:string}){
 return <PersonRow name={name} detail={detail} initials={initials(name)} className="hd-person"/>;
}
export function Facts({ items }: { items: Record<string, ReactNode> }) {
  return (
    <dl>
      {Object.entries(items).map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Badge({ value }: { value: string }) {
  const tone = /Overdue|Rejected/.test(value) ? "bad"
    : /Signed|Approved|On shift|Live|Passed/.test(value) ? "good"
    : /Pending|leave|Unassigned|Awaiting|Manual/.test(value) ? "warn" : "neutral";
  return <StatusChip label={value} tone={tone} className="hd-badge" />;
}
export function Load({
  name,
  count,
  max,
  after,
}: {
  name: string;
  count: number;
  max: number;
  after?: number;
}) {
  return (
    <div className="hd-load">
      <span>{name}</span>
      <progress max={max} value={after ?? count} />
      <b>
        {count}
        {after != null && " → " + after}
      </b>
    </div>
  );
}
export function Metric({
  label,
  value,
  trend,
}: {
  label: string;
  value: string | number;
  trend?: { values: number[]; change: string };
}) {
  return (
    <section className="rad-card hd-metric">
      <span>{label}</span>
      <div>
        <strong>{value}</strong>
      </div>
      <small>{trend?.change}</small>
    </section>
  );
}
