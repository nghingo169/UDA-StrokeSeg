import { useMemo } from "react";
import type { ReactNode } from "react";
import { TableVirtuoso, type TableComponents } from "react-virtuoso";

type VirtualizedTableBodyProps = {
  columns: ReactNode[];
  rowCount: number;
  label: string;
  tableClassName?: string;
  rowKeyAt: (index: number) => string | number;
  renderCellsAt: (index: number) => ReactNode;
  isSelectedAt?: (index: number) => boolean;
  rowClassNameAt?: (index: number) => string | undefined;
  onRowClickAt?: (index: number) => void;
  scrollParent?: HTMLElement;
};

export function VirtualizedTableBody({
  columns,
  rowCount,
  label,
  tableClassName,
  rowKeyAt,
  renderCellsAt,
  isSelectedAt,
  rowClassNameAt,
  onRowClickAt,
  scrollParent,
}: VirtualizedTableBodyProps) {
  const components = useMemo<TableComponents<number>>(
    () => ({
      Table: ({ children, style, ...tableProps }) => (
        <table
          {...tableProps}
          aria-label={label}
          aria-rowcount={rowCount + 1}
          className={["virtualized-table", tableClassName].filter(Boolean).join(" ")}
          style={style}
        >
          {children}
        </table>
      ),
      TableRow: ({ children, ...rowProps }) => {
        const index = rowProps["data-index"];
        const selected = isSelectedAt?.(index);
        return (
          <tr
            {...rowProps}
            aria-rowindex={index + 2}
            aria-selected={isSelectedAt ? selected : undefined}
            className={rowClassNameAt?.(index)}
            data-selected={isSelectedAt ? selected : undefined}
            data-virtual-index={index}
            onClick={() => onRowClickAt?.(index)}
          >
            {children}
          </tr>
        );
      },
    }),
    [isSelectedAt, label, onRowClickAt, rowClassNameAt, rowCount, tableClassName],
  );

  return (
    <TableVirtuoso<number>
      totalCount={rowCount}
      computeItemKey={(index) => rowKeyAt(index)}
      customScrollParent={scrollParent}
      useWindowScroll={!scrollParent}
      components={components}
      fixedHeaderContent={() => (
        <tr aria-rowindex={1}>
          {columns.map((column, index) => (
            <th key={index} scope="col">
              {column}
            </th>
          ))}
        </tr>
      )}
      itemContent={(index) => renderCellsAt(index)}
    />
  );
}
