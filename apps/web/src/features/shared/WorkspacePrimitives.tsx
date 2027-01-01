import { lazy, useId, useRef, useState, type ReactNode } from "react";
import { useWorkspaceMotion } from "@/hooks/useWorkspaceMotion";
import type { CaseStatus } from "@/types/strokeCase";
import type { IconName } from "@/types/workspace";

export const CornerstoneMaskViewer = lazy(() => import("../viewer/CornerstoneMaskViewer"));

export function CollapsibleSection({
  title,
  badge,
  defaultOpen = false,
  motionEnabled = true,
  children,
}: {
  title: string;
  badge?: string;
  defaultOpen?: boolean;
  motionEnabled?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  const panel = useRef<HTMLDivElement>(null);
  useWorkspaceMotion(panel, open ? "open" : null, undefined, motionEnabled);
  return (
    <div className={`collapse-section ${open ? "open" : ""}`}>
      <button
        type="button"
        className="collapse-trigger"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span>{title}</span>
        {badge && <em>{badge}</em>}
        <Icon name="chevron" size={15} />
      </button>
      <div id={panelId} hidden={!open}>
        <div className="collapse-panel" ref={panel}>{children}</div>
      </div>
    </div>
  );
}

export function CtaHint({ show, children }: { show: boolean; children: ReactNode }) {
  if (!show) return null;
  return (
    <p className="cta-hint" role="status">
      {children}
    </p>
  );
}

export type NotifyFn = (message: string, undo?: () => void) => void;

export function serviceReadout(apiStatus: "offline" | "connecting" | "online") {
  const tone = apiStatus === "online" ? "ok" : apiStatus === "connecting" ? "connecting" : "offline";
  const label = {
    ok: "Database connected",
    connecting: "Connecting to API",
    offline: "Database unavailable",
  }[tone];
  const detail = {
    ok: "The application API is responding. Worker telemetry is separate.",
    connecting: "Checking the application API connection.",
    offline: "The API did not answer. Live database data is unavailable.",
  }[tone];
  return { tone, label, detail };
}

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    camera: <><rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/></>,
    chat: <path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2ZM8 9h8m-8 4h5"/>,
    volume: <path d="M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>,
    hand: <path d="M7 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v8-5a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-13 4l-4-6a1.6 1.6 0 0 1 2.5-2L7 13Z"/>,
    reaction: <><circle cx="12" cy="12" r="9"/><path d="M9 9h.01M15 9h.01M8 14q4 5 8 0"/></>,
    activity: <path d="M3 12h4l2-7 4 14 2-7h6" />,
    alert: (
      <>
        <path d="M12 9v4M12 17h.01" />
        <path d="M10.3 3.7 2.5 17.2A2 2 0 0 0 4.2 20h15.6a2 2 0 0 0 1.7-2.8L13.7 3.7a2 2 0 0 0-3.4 0Z" />
      </>
    ),
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
      </>
    ),
    brain: (
      <>
        <path d="M9.5 4.5A3 3 0 0 0 4 6.2a3 3 0 0 0 .4 5.7A3.5 3.5 0 0 0 8 17.5c.4 1.5 1.8 2.5 3.5 2.5V4a3 3 0 0 0-2-.7ZM14.5 4.5A3 3 0 0 1 20 6.2a3 3 0 0 1-.4 5.7 3.5 3.5 0 0 1-3.6 5.6c-.4 1.5-1.8 2.5-3.5 2.5V4a3 3 0 0 1 2-.7Z" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    database: (
      <>
        <ellipse cx="12" cy="5" rx="8" ry="3" />
        <path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
      </>
    ),
    download: <path d="M12 3v12m-5-5 5 5 5-5M5 21h14" />,
    edit: (
      <>
        <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
      </>
    ),
    file: (
      <>
        <path d="M6 3h9l3 3v15H6z" />
        <path d="M14 3v4h4M9 12h6M9 16h6" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    layers: (
      <>
        <path d="m12 3-9 5 9 5 9-5-9-5Z" />
        <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
      </>
    ),
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
    logout: <path d="M10 17l5-5-5-5M15 12H3M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    mic: (
      <>
        <rect x="9" y="3" width="6" height="12" rx="3" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" />
      </>
    ),
    monitor: (
      <>
        <rect x="3" y="4" width="18" height="13" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </>
    ),
    more: (
      <>
        <circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" />
        <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
        <circle cx="19" cy="12" r="1" fill="currentColor" stroke="none" />
      </>
    ),
    pause: <path d="M9 5v14M15 5v14" />,
    people: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
      </>
    ),
    play: <path d="m8 5 11 7-11 7Z" />,
    plus: <path d="M12 5v14M5 12h14" />,
    refresh: (
      <path d="M20 6v5h-5M4 18v-5h5M18.5 9A7 7 0 0 0 6 6.5L4 11M5.5 15A7 7 0 0 0 18 17.5l2-4.5" />
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    server: (
      <>
        <rect x="3" y="4" width="18" height="6" rx="2" />
        <rect x="3" y="14" width="18" height="6" rx="2" />
        <path d="M7 7h.01M7 17h.01" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.5-2.4 1A8 8 0 0 0 15 6l-.3-2.6h-4L10.4 6A8 8 0 0 0 8 7L5.6 6 3.7 9.5l2 1.5a7 7 0 0 0 0 2l-2 1.5L5.6 18 8 17a8 8 0 0 0 2.4 1l.3 2.6h4L15 18a8 8 0 0 0 1.5-1l2.4 1 2-3.5-2-1.5a7 7 0 0 0 .1-1Z" />
      </>
    ),
    shield: (
      <>
        <path d="M12 3 4.5 6v5.5c0 4.6 3.1 7.6 7.5 9.5 4.4-1.9 7.5-4.9 7.5-9.5V6L12 3Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    sliders: <path d="M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6" />,
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    x: <path d="m6 6 12 12M18 6 6 18" />,
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export function displayCell(value: unknown, fallback = "—"): string {
  if (typeof value === "string" || typeof value === "number") {
    return String(value).trim() || fallback;
  }
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return fallback;
}

export function displayDateCell(value: unknown): string {
  const raw = displayCell(value, "");
  if (!raw) return "—";
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? raw : date.toLocaleString();
}

export function PageIntro({
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <section className="page-intro" data-ui-region="header">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children && <div className="intro-actions">{children}</div>}
    </section>
  );
}

export function BackToLogin({ onLogout }: { onLogout: () => void }) {
  return (
    <button type="button" className="secondary-button back-login" onClick={onLogout}>
      <Icon name="arrow" size={16} />
      Back to sign in
    </button>
  );
}

export function PagePager({
  label,
  page,
  pageCount,
  summary,
  onPrev,
  onNext,
}: {
  label: string;
  page: number;
  pageCount: number;
  summary: string;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <nav className="worklist-pager" aria-label={label}>
      <button
        type="button"
        className="secondary-button pager-arrow prev"
        aria-label="Previous page"
        disabled={page === 1}
        onClick={onPrev}
      >
        <Icon name="arrow" size={16} />
      </button>
      <span>{summary}</span>
      <button
        type="button"
        className="secondary-button pager-arrow"
        aria-label="Next page"
        disabled={page === pageCount}
        onClick={onNext}
      >
        <Icon name="arrow" size={16} />
      </button>
    </nav>
  );
}

export function StationBar({
  title,
  context,
  service,
  onBackToLogin,
  children,
}: {
  title: string;
  context: string;
  service?: { tone: string; label: string; detail: string };
  onBackToLogin?: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="sketch-top station-bar">
      <div>
        <h1>{title}</h1>
        <span className="sketch-muted">{context}</span>
      </div>
      {(children || service || onBackToLogin) && (
        <div className="sketch-top-actions">
          {onBackToLogin && <BackToLogin onLogout={onBackToLogin} />}
          {children}
          {service && (
            <span className={`engine-pill ${service.tone}`} role="status" title={service.detail}>
              <i /> {service.label}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function PriorityBadge({ status }: { status: CaseStatus }) {
  return (
    <span className={`priority ${status === "Critical" ? "critical" : status === "Priority" ? "warning" : "normal"}`}>
      {status}
    </span>
  );
}

export function formatOnset(onset: string) {
  const match = /^(\d+):(\d{2})$/.exec(onset);
  return match ? `${Number(match[1])}h ${match[2]}m` : onset;
}
