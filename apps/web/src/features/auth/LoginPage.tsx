import { type ReactNode } from "react";
import "./LoginPage.css";

export function LoginCard({ children }: { children: ReactNode }) {
  return (
    <section id="sign-in" className="login-card" aria-labelledby="signin-title" tabIndex={-1}>
      {children}
    </section>
  );
}
