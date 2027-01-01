import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";

export function useEntrance<T extends HTMLElement = HTMLElement>(key: string | boolean = true, fadeOnly = false) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || !key) return;
    const ctx = gsap.context(() => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        const items = element.querySelectorAll("[data-cx-enter]");
        gsap.from(items.length ? items : element, {
          ...(fadeOnly ? { opacity: 0.65, duration: 0.18, ease: "power2.out" } : { y: 5, opacity: 0.8, duration: 0.2, ease: "power3.out" }),
          stagger: items.length > 1 ? { amount: 0.08 } : 0,
          clearProps: "transform,opacity",
        });
      });
    }, element);
    return () => ctx.revert();
  }, [key, fadeOnly]);
  return ref;
}
