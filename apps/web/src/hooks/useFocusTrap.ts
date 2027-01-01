import { useEffect, type RefObject } from "react";

export function useFocusTrap(active: boolean, containerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!active || !containerRef.current) return;
    const root = containerRef.current;
    const opener = document.activeElement;
    const focusable = () =>
      Array.from(
        root.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => !el.hasAttribute("disabled") && el.offsetParent !== null);
    const first = focusable()[0];
    first?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const items = focusable();
      if (!items.length) return;
      const current = document.activeElement as HTMLElement | null;
      const index = items.indexOf(current ?? items[0]);
      if (event.shiftKey) {
        if (index <= 0) {
          event.preventDefault();
          items[items.length - 1]?.focus();
        }
      } else if (index === items.length - 1) {
        event.preventDefault();
        items[0]?.focus();
      }
    };
    root.addEventListener("keydown", onKeyDown);
    return () => {
      root.removeEventListener("keydown", onKeyDown);
      const current = document.activeElement;
      if (opener instanceof HTMLElement && opener.isConnected && (current === document.body || root.contains(current))) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [active, containerRef]);
}
