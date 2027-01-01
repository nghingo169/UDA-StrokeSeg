import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

export const VIRTUAL_ROWS_THRESHOLD = 60;

const focusableSelector =
  'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';

function findScrollParent(element: HTMLElement | null) {
  for (let parent = element; parent && parent !== document.body; parent = parent.parentElement) {
    if (/^(auto|scroll)$/.test(getComputedStyle(parent).overflowY)) return parent;
  }
  return undefined;
}

export function useVirtualRows(total: number) {
  const container = useRef<HTMLElement | null>(null);
  const pendingFocus = useRef<{ index: number; direction: 1 | -1 } | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [scrollParent, setScrollParent] = useState<HTMLElement>();
  const virtualized = total > VIRTUAL_ROWS_THRESHOLD && !expanded;

  const setContainer = useCallback((element: HTMLElement | null) => {
    container.current = element;
  }, []);

  useLayoutEffect(() => {
      if (virtualized) setScrollParent(findScrollParent(container.current));
    else setScrollParent(undefined);
  }, [virtualized, total]);

  useLayoutEffect(() => {
    if (!expanded || !pendingFocus.current) return;
      const { index, direction } = pendingFocus.current;
    pendingFocus.current = null;
      const rows = Array.from(
        container.current?.querySelectorAll<HTMLElement>("[data-virtual-index]") ?? [],
      );
      const rowIndex = rows.findIndex((row) => Number(row.dataset.virtualIndex) === index);
      if (rowIndex < 0) return;
      for (
        let nextIndex = rowIndex + direction;
        nextIndex >= 0 && nextIndex < rows.length;
        nextIndex += direction
      ) {
        const targets = rows[nextIndex].querySelectorAll<HTMLElement>(focusableSelector);
        const target = direction > 0 ? targets[0] : targets[targets.length - 1];
        if (target) {
          target.focus();
          break;
        }
      }
  }, [expanded]);

  useEffect(() => {
    const expand = () => flushSync(() => setExpanded(true));
    const expandForFind = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f") expand();
    };
    window.addEventListener("beforeprint", expand);
    window.addEventListener("keydown", expandForFind);
    return () => {
      window.removeEventListener("beforeprint", expand);
      window.removeEventListener("keydown", expandForFind);
    };
  }, []);

  const onKeyDownCapture = useCallback((event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Tab" || !virtualized) return;
    const active = document.activeElement;
    const root = container.current;
    if (!(active instanceof HTMLElement) || !root?.contains(active)) return;
    const tabbable = root.querySelectorAll<HTMLElement>(focusableSelector);
    const edgeTarget = event.shiftKey ? tabbable[0] : tabbable[tabbable.length - 1];
    if (edgeTarget !== active) return;

    const row = active.closest<HTMLElement>("[data-virtual-index], [data-index]");
    const index = Number(row?.dataset.virtualIndex ?? row?.dataset.index);
    const direction = event.shiftKey ? -1 : 1;
    if (!Number.isInteger(index) || index + direction < 0 || index + direction >= total) return;
    event.preventDefault();
    pendingFocus.current = { index, direction };
    flushSync(() => setExpanded(true));
  }, [total, virtualized]);

  return { virtualized, scrollParent, setContainer, onKeyDownCapture };
}
