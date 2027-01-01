import { useEffect, useRef } from "react";
import { noteActivity } from "../services/workspaceApi";

const IDLE_TIMEOUT_MS = 15 * 60 * 1000;

/** 15m idle + emergency keep-alive */
export function useSessionTimeout({
  enabled,
  keepAlive,
  onIdle,
}: {
  enabled: boolean;
  keepAlive: boolean;
  onIdle: () => void;
}) {
  const onIdleRef = useRef(onIdle);
  onIdleRef.current = onIdle;

  useEffect(() => {
    if (!enabled) return;
    let timer = window.setTimeout(() => {
      if (!keepAlive) onIdleRef.current();
    }, IDLE_TIMEOUT_MS);
    let lastWrite = 0;
    const bump = () => {
      if (Date.now() - lastWrite > 5000) {
        noteActivity();
        lastWrite = Date.now();
      }
      window.clearTimeout(timer);
      if (keepAlive) return;
      timer = window.setTimeout(() => onIdleRef.current(), IDLE_TIMEOUT_MS);
    };
    const events = ["mousemove", "mousedown", "keydown", "touchstart", "scroll", "wheel"] as const;
    events.forEach((event) => window.addEventListener(event, bump, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, bump));
    };
  }, [enabled, keepAlive]);
}

