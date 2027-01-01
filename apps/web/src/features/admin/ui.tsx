import { StatusChip } from "../shared/StatusChip";
import type { ReactNode as Node } from "react";
import { Icon } from "../shared/WorkspacePrimitives";
import { VirtualizedTable } from "../shared/VirtualizedTable";
export { Icon };
export function Screen({
  label,
  title,
  description,
  actions,
  titleAction,
  side,
  children,
}: {
  label: string;
  title: string;
  description?: string;
  actions?: Node;
  titleAction?: Node;
  side?: Node;
  children: Node;
}) {
  return (
    <div className="it-panes">
      <section className="it-body">
        <header data-ui-region="header">
          <div className={titleAction ? "it-heading" : undefined}>
            <small>{label}</small>
            {titleAction ? (
              <div className="it-title-row">
                <h1>{title}</h1>
                <div className="it-actions">{titleAction}</div>
              </div>
            ) : (
              <h1>{title}</h1>
            )}
            {description && <p>{description}</p>}
          </div>
          {actions && <div className="it-actions">{actions}</div>}
        </header>
        {children}
      </section>
      {side && (
        <aside className="it-side" aria-label="Details">
          {side}
        </aside>
      )}
    </div>
  );
}
export function Badge({ children }: { children: string }) {
  const tone = /^(active|enabled|completed|running|done|available|within sla|healthy)$/i.test(
    children,
  )
    ? "good"
    : /missing|not connected/i.test(children)
      ? "warn"
      : /locked|failed/i.test(children)
        ? "bad"
        : "";
  return <StatusChip label={children} tone={tone || "neutral"} className={"it-tag " + tone} />;
}
export function Facts({
  title,
  rows,
  children,
}: {
  title?: string;
  rows: Node[][];
  children?: Node;
}) {
  return (
    <section className="it-box">
      {title && <h2>{title}</h2>}
      {rows.map(([k, v], i) => (
        <div className="it-row" key={i}>
          <span>{k}</span>
          <span>{v ?? "—"}</span>
        </div>
      ))}
      {children}
    </section>
  );
}
export function Grid({
  title,
  columns,
  rows,
  selected,
  onSelect,
  fill,
  children,
  empty = "No records available.",
}: {
  title?: string;
  columns: string[];
  rows: Node[][];
  selected?: number;
  onSelect?: (i: number) => void;
  fill?: boolean;
  children?: Node;
  empty?: string;
}) {
  const label = title || columns.join(", ");
  return (
    <section className={"it-box " + (fill ? "it-fill" : "")}>
      {title && <h2>{title}</h2>}
      <VirtualizedTable
        rows={rows}
        columns={columns}
        className="it-scroll"
        label={label}
        rowKey={(_, index) => index}
        isSelected={onSelect ? (_, index) => selected === index : undefined}
        rowClassName={onSelect ? (_, index) => selected === index ? "chosen" : "" : undefined}
        onRowClick={onSelect ? (_, index) => onSelect(index) : undefined}
        renderCells={(row, index) => (
          <>
            {row.map((cell, column) => (
              <td key={column}>
                {column === 0 && onSelect ? (
                  <button aria-pressed={selected === index}>{cell}</button>
                ) : (
                  cell
                )}
              </td>
            ))}
          </>
        )}
      />
      {!rows.length && <p role="status">{empty}</p>}
      {children}
    </section>
  );
}
export function Search({
  value,
  set,
  placeholder,
}: {
  value: string;
  set: (s: string) => void;
  placeholder: string;
}) {
  return (
    <div className="it-search">
      <Icon name="search" size={16} />
      <label className="workspace-field">
        <input
          type="search"
          aria-label={placeholder}
          placeholder={placeholder}
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      </label>
    </div>
  );
}
export { KpiCard as Metric } from "../shared/ClinicalCharts";
