import { useLayoutEffect, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export const fullMotion = "(prefers-reduced-motion: no-preference)";

export function useLandingMotion(root: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const hero = root.current;
    if (!hero) return;
    const context = gsap.context(() => {
      const media = gsap.matchMedia(hero);
      media.add(fullMotion, () => {
        const entrance = gsap.timeline({ defaults: { ease: "power3.out" } })
          .from("[data-hero-line]", { yPercent: 105, duration: .68, stagger: .09 }, 0)
          .from("[data-hero-copy]", { y: 10, opacity: 0, duration: .48, stagger: .08 }, .23);
        if (window.location.hash !== "#sign-in") {
          entrance.from("[data-sign-in-entrance]", {
            y: 14, opacity: .45, clipPath: "inset(9% 0 0 0)", duration: .58,
          }, .30);
        }

        const light = gsap.to(".landing-beam", {
          opacity: .65, x: 10, y: -4, duration: 3.4, ease: "sine.inOut",
          repeat: 3, yoyo: true, paused: true,
        });
        const art = ScrollTrigger.create({
          trigger: ".landing-scene",
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => light.paused(document.hidden || !self.isActive),
        });
        const syncVisibility = () => light.paused(document.hidden || !art.isActive);
        document.addEventListener("visibilitychange", syncVisibility);
        syncVisibility();
        return () => document.removeEventListener("visibilitychange", syncVisibility);
      });
      return () => media.revert();
    }, hero);
    return () => context.revert();
  }, [root]);
}

export function usePointerTilt(root: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const frame = root.current;
    const surface = frame?.querySelector<HTMLElement>("[data-tilt-surface]");
    if (!frame || !surface) return;
    const context = gsap.context(() => {
      const media = gsap.matchMedia(frame);
      media.add(`${fullMotion} and (hover: hover) and (pointer: fine)`, () => {
        const rotateX = gsap.quickTo(surface, "rotationX", { duration: .24, ease: "power3.out" });
        const rotateY = gsap.quickTo(surface, "rotationY", { duration: .24, ease: "power3.out" });
        const cap = gsap.utils.clamp(-1, 1);
        const reset = () => {
          frame.removeAttribute("data-tilting");
          rotateX(0);
          rotateY(0);
        };
        const move = (event: PointerEvent) => {
          if (event.pointerType === "touch" || frame.matches(":focus-within")) return;
          const bounds = frame.getBoundingClientRect();
          const x = cap((event.clientX - bounds.left) / bounds.width * 2 - 1);
          const y = cap((event.clientY - bounds.top) / bounds.height * 2 - 1);
          frame.style.setProperty("--edge-x", `${(x + 1) * 50}%`);
          frame.style.setProperty("--edge-y", `${(y + 1) * 50}%`);
          frame.setAttribute("data-tilting", "");
          rotateX(-y * 3);
          rotateY(x * 3);
        };
        frame.addEventListener("pointermove", move);
        frame.addEventListener("pointerleave", reset);
        frame.addEventListener("pointercancel", reset);
        frame.addEventListener("focusin", reset);
        return () => {
          frame.removeEventListener("pointermove", move);
          frame.removeEventListener("pointerleave", reset);
          frame.removeEventListener("pointercancel", reset);
          frame.removeEventListener("focusin", reset);
          frame.removeAttribute("data-tilting");
          frame.style.removeProperty("--edge-x");
          frame.style.removeProperty("--edge-y");
        };
      });
      return () => media.revert();
    }, frame);
    return () => context.revert();
  }, [root]);
}
