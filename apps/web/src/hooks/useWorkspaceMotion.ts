import { useLayoutEffect, type RefObject } from "react";
import { gsap } from "gsap";

export const fullMotion = "(prefers-reduced-motion: no-preference)";

export function useWorkspaceMotion(
  ref: RefObject<HTMLElement | null>,
  change: string | number | boolean | null | undefined,
  selector?: string,
  enabled = true,
) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || !enabled || change == null) return;

    const context = gsap.context(() => {
      const media = gsap.matchMedia(root);
      media.add(fullMotion, () => {
        const targets = selector ? root.querySelectorAll(selector) : [root];
        if (!targets.length) return;

        gsap.from(targets, {
          opacity: .92,
          duration: .18,
          ease: "power2.out",
          clearProps: "opacity",
        });
      });
      return () => media.revert();
    }, root);
    return () => context.revert();
  }, [ref, change, selector, enabled]);
}
