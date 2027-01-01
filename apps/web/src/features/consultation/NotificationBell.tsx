import { useEffect, useRef, useState } from "react";
import "./invitations.css";

export type Notice = {
  id: string;
  title: string; // "Dr. Nguyen Thanh Ha invited you"
  sessionId: string;
  time?: string; // "just now", "09:12"
  onView?: () => void;
};

export function NotificationBell({ items }: { items: Notice[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div className="cx-bell" ref={root}>
      <button
        type="button"
        className="cx-bell-button"
        aria-label={`Notifications (${items.length})`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 7 3 9H3c0-2 3-2 3-9M10 21h4" />
        </svg>
        {items.length > 0 && <span className="cx-bell-count">{items.length}</span>}
      </button>
      {open && (
        <div className="cx-bell-panel">
          <h3>Notifications</h3>
          {!items.length && <p>No notifications.</p>}
          <ul>
            {items.map((n) => (
              <li key={n.id}>
                <div>
                  <strong>{n.title}</strong>
                  <small>{[n.sessionId, n.time].filter(Boolean).join(" · ")}</small>
                </div>
                {n.onView && (
                  <button type="button" onClick={() => { setOpen(false); n.onView?.(); }}>
                    View
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}