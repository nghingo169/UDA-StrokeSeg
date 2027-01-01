import { lazy, Suspense, useCallback, type ReactNode } from "react";
import { useVirtualRows } from "../../hooks/useVirtualRows";

export type VirtualizedTableProps<Row> = {
  rows: Row[];
  columns: ReactNode[];
  label: string;
  className: string;
  tagName?: "div" | "section";
  tableClassName?: string;
  tabIndex?: number;
  dataUiScroll?: boolean;
  rowKey: (row: Row, index: number) => string | number;
  renderCells: (row: Row, index: number) => ReactNode;
  isSelected?: (row: Row, index: number) => boolean;
  rowClassName?: (row: Row, index: number) => string | undefined;
  onRowClick?: (row: Row, index: number) => void;
  empty?: ReactNode;
};

const VirtualizedTableBody = lazy(() =>
  import("./VirtualizedTableBody").then((module) => ({
    default: module.VirtualizedTableBody,
  })),
);

export function VirtualizedTable<Row>(props: VirtualizedTableProps<Row>) {
  const {
    rows,
    columns,
    label,
    className,
    tagName = "div",
    tableClassName,
    tabIndex,
    dataUiScroll = false,
    rowKey,
    renderCells,
    isSelected,
    rowClassName,
    onRowClick,
    empty,
  } = props;
  const { virtualized, scrollParent, setContainer, onKeyDownCapture } = useVirtualRows(rows.length);
  const rowKeyAt = useCallback((index: number) => rowKey(rows[index], index), [rowKey, rows]);
  const renderCellsAt = useCallback(
    (index: number) => renderCells(rows[index], index),
    [renderCells, rows],
  );
  const isSelectedAt = useCallback(
    (index: number) => isSelected?.(rows[index], index) ?? false,
    [isSelected, rows],
  );
  const rowClassNameAt = useCallback(
    (index: number) => rowClassName?.(rows[index], index),
    [rowClassName, rows],
  );
  const onRowClickAt = useCallback(
    (index: number) => onRowClick?.(rows[index], index),
    [onRowClick, rows],
  );
  const Wrapper = tagName;

  return (
    <Wrapper
      ref={setContainer}
      className={className}
      role="region"
      aria-label={label}
      tabIndex={tabIndex}
      data-ui-scroll={dataUiScroll ? "" : undefined}
      onKeyDownCapture={onKeyDownCapture}
    >
      {virtualized ? (
        <Suspense fallback={<p role="status">Loading virtualized rows…</p>}>
          <VirtualizedTableBody
            columns={columns}
            rowCount={rows.length}
            label={label}
            tableClassName={tableClassName}
            rowKeyAt={rowKeyAt}
            renderCellsAt={renderCellsAt}
            isSelectedAt={isSelected ? isSelectedAt : undefined}
            rowClassNameAt={rowClassName ? rowClassNameAt : undefined}
            onRowClickAt={onRowClick ? onRowClickAt : undefined}
            scrollParent={scrollParent}
          />
        </Suspense>
      ) : (
        <table aria-label={label} aria-rowcount={rows.length + 1} className={tableClassName}>
          <thead>
            <tr aria-rowindex={1}>
              {columns.map((column, index) => (
                <th key={index} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const selected = isSelected?.(row, index);
              return (
                <tr
                  key={rowKey(row, index)}
                  aria-rowindex={index + 2}
                  aria-selected={isSelected ? selected : undefined}
                  className={rowClassName?.(row, index)}
                  data-selected={isSelected ? selected : undefined}
                  data-virtual-index={index}
                  onClick={() => onRowClick?.(row, index)}
                >
                  {renderCells(row, index)}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {!rows.length && empty}
    </Wrapper>
  );
}
