import type { ReactNode } from "react";
import { VirtualizedTable } from "./VirtualizedTable";

export function TabChips({
  tabs,
  selected,
  onChange,
  label,
  className,
}: {
  tabs: { label: string; count?: number }[];
  selected: string;
  onChange: (name: string) => void;
  label: string;
  className: string;
}) {
  return (
    <div className={className} role="group" data-ui-region="toolbar" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.label}
          type="button"
          aria-pressed={selected === tab.label}
          onClick={() => onChange(tab.label)}
        >
          {tab.label}
          {tab.count != null && (
            <>
              {" "}
              <b>{tab.count}</b>
            </>
          )}
        </button>
      ))}
    </div>
  );
}

export function DataTable<Row extends { id: string }>({
  rows,
  columns,
  selected,
  onSelect,
  label,
}: {
  rows: Row[];
  columns: { title: string; render: (row: Row) => ReactNode; description?: (row: Row) => ReactNode }[];
  selected?: string;
  onSelect: (row: Row) => void;
  label: string;
}) {
  return (
    <VirtualizedTable
      rows={rows}
      columns={columns.map((column) => column.title)}
      className="clinical-table"
      label={label}
      tabIndex={0}
      dataUiScroll
      rowKey={(row) => row.id}
      isSelected={(row) => row.id === selected}
      onRowClick={(row) => onSelect(row)}
      renderCells={(row) => (
        <>
          {columns.map((column, index) => (
            <td key={column.title}>
              {index === 0 ? (
                <button
                  type="button"
                  aria-pressed={row.id === selected}
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelect(row);
                  }}
                >
                  {column.render(row)}
                </button>
              ) : (
                column.render(row)
              )}
              {column.description?.(row)}
            </td>
          ))}
        </>
      )}
    />
  );
}
