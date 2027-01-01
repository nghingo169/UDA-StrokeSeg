import { useLayoutEffect, useRef, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { fullMotion } from "../../hooks/useWorkspaceMotion";

gsap.registerPlugin(ScrollToPlugin, ScrollTrigger);

function focusHeading(target: HTMLElement) {
  target.focus({ preventScroll: true });
}

const instantMotion = {
  scroll(target: HTMLElement) {
    target.scrollIntoView({ behavior: "instant", block: "start" });
    focusHeading(target);
  },
};

export function useLandingMotion(root: RefObject<HTMLDivElement | null>) {
  const actions = useRef(instantMotion);

  useLayoutEffect(() => {
    const page = root.current;
    if (!page) return;
    const media = gsap.matchMedia(page);

    media.add(fullMotion, (context) => {
      if (!page.matches(":focus-within") && !window.location.hash) {
        gsap.from("[data-hero]", { opacity: .65, y: 12, duration: .48, clearProps: "opacity,transform" });
      }

      page.querySelectorAll<HTMLElement>("[data-reveal]").forEach((card) => {
        gsap.from(card, {
          opacity: .45, y: 15, duration: .38, ease: "power2.out",
          immediateRender: false, clearProps: "opacity,transform",
          scrollTrigger: { trigger: card, start: "top 92%", once: true },
        });
      });

      context.add("scrollToHeading", (target: HTMLElement) => {
        gsap.to(window, {
          duration: .65, ease: "power2.out", overwrite: "auto",
          scrollTo: { y: target, offsetY: 24, autoKill: true },
          onComplete: () => focusHeading(target),
        });
      });

      const answers = [...page.querySelectorAll<HTMLDetailsElement>(".landing-faq details")];
      context.add("revealAnswer", (details: HTMLDetailsElement) => {
        const answer = details.querySelector("p");
        if (!answer) return;
        gsap.killTweensOf(answer);
        if (!details.open) {
          gsap.set(answer, { clearProps: "opacity,transform" });
          return;
        }
        gsap.fromTo(answer, { opacity: .7, y: -4 }, {
          opacity: 1, y: 0, duration: .25, ease: "power2.out", clearProps: "opacity,transform",
        });
      });
      const revealAnswer = (event: Event) => context.revealAnswer(event.currentTarget as HTMLDetailsElement);
      answers.forEach((details) => details.addEventListener("toggle", revealAnswer));
      actions.current = {
        scroll: (target) => context.scrollToHeading(target),
      };
      return () => {
        answers.forEach((details) => details.removeEventListener("toggle", revealAnswer));
        actions.current = instantMotion;
      };
    });

    media.add(`${fullMotion} and (pointer: fine) and (hover: hover)`, () => {
      const hero = page.querySelector<HTMLElement>(".landing-hero");
      const image = page.querySelector<HTMLElement>("[data-parallax]");
      const signIn = page.querySelector<HTMLElement>("#sign-in");
      if (!hero || !image) return;
      const x = gsap.quickTo(image, "x", { duration: .55 });
      const y = gsap.quickTo(image, "y", { duration: .55 });
      const reset = () => { x(0); y(0); };
      const settle = () => {
        reset();
        x.tween.progress(1);
        y.tween.progress(1);
      };
      const move = (event: PointerEvent) => {
        if (event.pointerType === "touch" || signIn?.matches(":focus-within")) return;
        const bounds = hero.getBoundingClientRect();
        x((event.clientX - bounds.left) / bounds.width * 14 - 7);
        y((event.clientY - bounds.top) / bounds.height * 10 - 5);
      };
      hero.addEventListener("pointermove", move);
      hero.addEventListener("pointerleave", reset);
      signIn?.addEventListener("focusin", settle);
      return () => {
        hero.removeEventListener("pointermove", move);
        hero.removeEventListener("pointerleave", reset);
        signIn?.removeEventListener("focusin", settle);
      };
    });

    return () => media.revert();
  }, [root]);

  return actions;
}
