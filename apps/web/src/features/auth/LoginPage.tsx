import { useEffect, useRef, type ReactNode } from "react";
import { usePointerTilt } from "../landing/landingMotion";
import "./LoginPage.css";

export function LoginCard({ children }: { children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  const signIn = useRef<HTMLElement>(null);
  usePointerTilt(frame);

  useEffect(() => {
    if (window.location.hash === "#sign-in") {
      signIn.current?.focus({ preventScroll: true });
      signIn.current?.scrollIntoView({ block: "nearest" });
    }
  }, []);

  return (
    <div className="landing-tilt sign-in-frame" ref={frame} data-sign-in-entrance>
      <section ref={signIn} id="sign-in" className="login-card tilt-surface" data-tilt-surface
        aria-labelledby="signin-title" tabIndex={-1}>
        {children}
      </section>
    </div>
  );
}
