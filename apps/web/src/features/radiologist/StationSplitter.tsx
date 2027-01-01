import { useLayoutEffect, useRef } from "react";

type Props = {
  side: "tools" | "note";
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
};

export function StationSplitter({ side, collapsed, setCollapsed }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ origin: 0, limit: 0 });
  const left = side === "tools";
  const direction = left ? 1 : -1;
  const minimum = left ? 56 : 360;
  const maximum = left ? 300 : 620;
  const variable = left ? "--tools-width" : "--note-width";

  function panel(handle: HTMLDivElement) {
    return (left ? handle.previousElementSibling : handle.nextElementSibling) as HTMLElement;
  }

  // Track the rendered width, including collapse buttons and responsive limits.
  useLayoutEffect(() => {
    const handle = ref.current!;
    const rail = panel(handle);
    if (left && !collapsed) handle.parentElement!.style.removeProperty("--compact-tools-width");
    const observer = new ResizeObserver(() => {
      handle.setAttribute("aria-valuenow", String(rail.offsetWidth));
    });
    observer.observe(rail);
    return () => observer.disconnect();
  }, [side, collapsed]);

  function widthLimit(handle: HTMLDivElement) {
    const layout = handle.parentElement!;
    const viewer = layout.querySelector<HTMLElement>(".viewer")!;
    const available = panel(handle).offsetWidth + viewer.offsetWidth;
    // Reserve space for the MRI toolbar and slice controls.
    return Math.min(maximum, available - 360);
  }

  function resize(handle: HTMLDivElement, width: number, limit = widthLimit(handle)) {
    const layout = handle.parentElement!;
    const next = Math.max(minimum, Math.min(limit, Math.round(width)));
    const compact = left && next < 152;
    layout.style.setProperty(compact ? "--compact-tools-width" : variable, next + "px");
    if (compact !== collapsed) setCollapsed(compact);
  }

  function reset(handle: HTMLDivElement) {
    handle.parentElement!.style.removeProperty(variable);
    if (collapsed) setCollapsed(false);
  }

  return (
    <div
      ref={ref}
      className={`station-splitter station-splitter-${side}`}
      role="separator"
      aria-label={left ? "Resize MRI tools" : "Resize diagnostic note"}
      aria-orientation="vertical"
      aria-valuemin={collapsed ? (left ? 56 : 64) : minimum}
      aria-valuemax={maximum}
      tabIndex={0}
      title="Drag to resize · Double-click to reset"
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        const handle = event.currentTarget;
        drag.current = {
          origin: panel(handle).offsetWidth - direction * event.clientX,
          limit: widthLimit(handle),
        };
        handle.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const handle = event.currentTarget;
        if (!event.isPrimary || !handle.hasPointerCapture(event.pointerId)) return;
        const width = drag.current.origin + direction * event.clientX;
        if (!left && collapsed && width <= 64) return;
        resize(handle, width, drag.current.limit);
      }}
      onDoubleClick={(event) => reset(event.currentTarget)}
      onKeyDown={(event) => {
        const handle = event.currentTarget;
        const width = panel(handle).offsetWidth;
        switch (event.key) {
          case "ArrowLeft": resize(handle, width - direction * 8); break;
          case "ArrowRight": resize(handle, width + direction * 8); break;
          case "Home": resize(handle, minimum); break;
          case "End": resize(handle, maximum); break;
          case "Enter": reset(handle); break;
          default: return;
        }
        event.preventDefault();
      }}
    />
  );
}
