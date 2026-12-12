import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  fetchCurrentUser,
  fetchOperationsDashboard,
  fetchOversight,
  loginApi,
  listAuditRecords,
  listDirectoryUsers,
  listModels,
  listNotifications,
  listQuarantineRecords,
  logoutApi,
  pingApi,
  reassignFallback,
  saveMaskRevision,
  saveClinicalNote,
  savePhysicianFeedback,
  signOffStudy,
  type WorkspaceNotification,
} from "./services/workspaceApi";
import { ConsultationLobby, RequestConsultationDialog } from "./features/consultation/ConsultationLobby";
import { VirtualReviewRoom } from "./features/consultation/VirtualReviewRoom";
import { RadiologistScheduleView } from "./features/radiologist/ShiftCalendar";
import { ClinicalComposer } from "./features/shared/ClinicalComposer";
import LandingPage from "./features/landing/LandingPage";
import type { MaskTool, MaskViewerHandle } from "./features/viewer/CornerstoneMaskViewer";
import { invalidateStudySeriesCache } from "./services/niftiDataset";
import type { CaseStatus, StrokeCase } from "./types/strokeCase";
import { MASK_SOURCE_LABEL, type MaskSource } from "./types/mask.types";
import { mapLiveStudy, useStudies, type LiveStudy } from "./hooks/useStudies";
import { useDashboardData, type DashboardData } from "./hooks/useDashboardData";
import { useFocusTrap } from "./hooks/useFocusTrap";
import { useSessionTimeout } from "./hooks/useSessionTimeout";
import { navByRole, roles, STANDING_CHAIR_ROLE, subPages } from "./config/workspace";
import type { IconName, Role, SubPage } from "./types/workspace";
import {
  impressionSentence,
  maskIsEmpty,
  measurementSentence,
  patientLine,
  sexInitial,
  territoryPhrase,
} from "./utils/studyPresentation";

const CornerstoneMaskViewer = lazy(() => import("./features/viewer/CornerstoneMaskViewer"));

type AuthScreen = "login" | "expired" | "no-role";
type GateState = "sign-in" | "redirecting" | "no-access" | "expired";
type SessionProfile = {
  display_name?: string;
  full_name?: string;
  username?: string;
  employee_id?: string;
  email?: string;
  department?: string;
  initials?: string;
};

const LOCK_GRACE_MS = 5 * 60 * 1000;
/** Where "Continue with hospital SSO" sends the browser (OIDC/SAML start endpoint). */
const SSO_START_URL = String(import.meta.env.VITE_SSO_START_URL || "").trim();
const HOSPITAL_PASSWORD_RESET_URL = String(import.meta.env.VITE_HOSPITAL_PASSWORD_RESET_URL || "").trim();
function CollapsibleSection({
  title,
  badge,
  defaultOpen = false,
  children,
}: {
  title: string;
  badge?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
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
      {open && (
        <div className="collapse-panel" id={panelId}>
          {children}
        </div>
      )}
    </div>
  );
}

function CtaHint({ show, children }: { show: boolean; children: ReactNode }) {
  if (!show) return null;
  return (
    <p className="cta-hint" role="status">
      {children}
    </p>
  );
}

function TermTip({ tip, children }: { tip: string; children: ReactNode }) {
  return (
    <abbr className="term-tip" title={tip}>
      {children}
    </abbr>
  );
}

type NotifyFn = (message: string, undo?: () => void) => void;

function useBusyAction(notify: NotifyFn) {
  const [busyKey, setBusyKey] = useState("");
  const run = (key: string, successMessage: string, action?: () => void, undo?: () => void) => {
    if (busyKey) return;
    setBusyKey(key);
    window.setTimeout(() => {
      action?.();
      setBusyKey("");
      notify(successMessage, undo);
    }, 650);
  };
  return { busyKey, run, isBusy: (key: string) => busyKey === key };
}

function AppToast({
  toast,
  onDismiss,
}: {
  toast: { message: string; undo?: () => void } | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;
  return (
    <div className="toast" role="status" aria-live="polite">
      <span>
        <Icon name="check" size={15} />
      </span>
      <span className="toast-message">{toast.message}</span>
      {toast.undo && (
        <button
          type="button"
          className="toast-undo"
          onClick={() => {
            toast.undo?.();
            onDismiss();
          }}
        >
          Undo
        </button>
      )}
    </div>
  );
}

function directoryUnreachable(cause: unknown) {
  const raw = cause instanceof Error ? cause.message : "";
  return !raw || /^API 5\d\d/.test(raw) || /failed to fetch|network|load failed|econnrefused/i.test(raw);
}

function signInFailureMessage(cause: unknown) {
  if (directoryUnreachable(cause)) {
    return "The sign-in service isn’t responding. Check your connection and try again.";
  }
  const raw = cause instanceof Error ? cause.message : "";
  if (/^API 429\b|too many (attempts|requests)/i.test(raw)) {
    return "Too many sign-in attempts. Wait a moment and try again.";
  }
  if (/^API (400|401)\b|invalid credentials|unknown user|invalid password/i.test(raw)) {
    return "Check your user name and password, then try again.";
  }
  return "Sign-in failed. Try again or contact your hospital IT service desk.";
}

function serviceReadout(apiStatus: "offline" | "connecting" | "online") {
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


function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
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

function schedulePathOpen() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  return path === "/schedule" || path.endsWith("/schedule");
}

function setSchedulePath(open: boolean, mode: "push" | "replace") {
  const url = new URL(window.location.href);
  const openNow = schedulePathOpen();
  if (open === openNow) return;
  url.pathname = open ? "/schedule" : "/";
  window.history[mode === "push" ? "pushState" : "replaceState"]({}, "", url);
}

function App() {
  const [authed, setAuthed] = useState(false);
  const [profile, setProfile] = useState<SessionProfile | null>(null);
  const [profileError, setProfileError] = useState("");
  const [authScreen, setAuthScreen] = useState<AuthScreen>("login");
  const [role, setRole] = useState<Role>("radiologist");
  const [activeNav, setActiveNav] = useState(0);
  const [scheduleOpen, setScheduleOpen] = useState(() => schedulePathOpen());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const [sessionLocked, setSessionLocked] = useState(false);
  const [lockDeadline, setLockDeadline] = useState<number | null>(null);
  const [showAccount, setShowAccount] = useState(false);
  const [consultationId, setConsultationId] = useState<string | null>(null);
  const [emergencyKeepAlive, setEmergencyKeepAlive] = useState(false);
  const [hasUnsavedWork, setHasUnsavedWork] = useState(false);
  const [apiStatus, setApiStatus] = useState<"offline" | "connecting" | "online">("connecting");

  const pushToast: NotifyFn = (message, undo) => setToast({ message, undo });

  useEffect(() => {
    if (!authed) {
      setProfile(null);
      setProfileError("");
      return;
    }
    let active = true;
    setProfileError("");
    void fetchCurrentUser<SessionProfile>()
      .then((user) => {
        if (active) setProfile(user);
      })
      .catch((cause: unknown) => {
        if (active) {
          setProfile(null);
          setProfileError(cause instanceof Error ? cause.message : "Could not load your directory profile.");
        }
      });
    return () => {
      active = false;
    };
  }, [authed, role]);

  useEffect(() => {
    const syncSchedule = () => {
      const open = schedulePathOpen();
      setScheduleOpen(open);
      if (open) {
        setActiveNav(0);
        setShowAccount(false);
        setConsultationId(null);
      }
    };
    window.addEventListener("popstate", syncSchedule);
    return () => window.removeEventListener("popstate", syncSchedule);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const syncApi = async () => {
      setApiStatus("connecting");
      const up = await pingApi();
      if (!cancelled) setApiStatus(up ? "online" : "offline");
    };
    void syncApi();
    return () => {
      cancelled = true;
    };
  }, [authed, role]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.undo ? 10000 : 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!hasUnsavedWork) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedWork]);

  useSessionTimeout({
    enabled: authed && !sessionLocked,
    keepAlive: emergencyKeepAlive,
    onIdle: () => {
      setSessionLocked(true);
      setLockDeadline(Date.now() + LOCK_GRACE_MS);
      pushToast("Session locked after 15 minutes of inactivity");
    },
  });

  useEffect(() => {
    if (!sessionLocked || !lockDeadline) return;
    const timer = window.setInterval(() => {
      if (Date.now() >= lockDeadline) {
            setAuthed(false);
        setSessionLocked(false);
        setLockDeadline(null);
        setAuthScreen("expired");
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sessionLocked, lockDeadline]);

  const completeLogin = (nextRole: Role) => {
    setAuthed(true);
    setRole(nextRole);
    setActiveNav(0);
    setShowAccount(false);
    setConsultationId(null);
    if (nextRole === "radiologist" && schedulePathOpen()) {
      setScheduleOpen(true);
    } else {
      setScheduleOpen(false);
      setSchedulePath(false, "replace");
    }
    setSessionLocked(false);
    setLockDeadline(null);
    const url = new URL(window.location.href);
    url.searchParams.set("role", nextRole);
    url.searchParams.delete("study");
    url.hash = "";
    window.history.replaceState({}, "", url);
    window.scrollTo(0, 0);
    pushToast(`Signed in as ${roles[nextRole].label}`);
  };

  const openSchedule = () => {
    setShowAccount(false);
    setConsultationId(null);
    setSidebarOpen(false);
    setActiveNav(0);
    setScheduleOpen(true);
    setSchedulePath(true, "push");
  };

  const closeSchedule = () => {
    setScheduleOpen(false);
    setActiveNav(0);
    setSchedulePath(false, "push");
  };

  const logout = () => {
    logoutApi();
    setAuthed(false);
    setSessionLocked(false);
    setShowAccount(false);
    setAuthScreen("login");
    setHasUnsavedWork(false);
  };

  if (!authed) {
    return (
      <div className="dark-glass">
        <AuthViews screen={authScreen} onScreenChange={setAuthScreen} onLogin={completeLogin} />
        <AppToast toast={toast} onDismiss={() => setToast(null)} />
      </div>
    );
  }

  return (
    <div className="app-shell sketch-app dark-glass">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <Sidebar
        role={role}
        profile={profile}
        profileError={profileError}
        activeNav={role === "radiologist" && scheduleOpen ? -1 : activeNav}
        open={sidebarOpen}
        onNavigate={(index) => {
          setShowAccount(false);
          setConsultationId(null);
          setScheduleOpen(false);
          setActiveNav(index);
          setSchedulePath(false, "push");
        }}
        onClose={() => setSidebarOpen(false)}
        onOpenAccount={() => {
          setShowAccount(true);
          setConsultationId(null);
          setSidebarOpen(false);
        }}
        onLockNow={() => {
          setSessionLocked(true);
          setLockDeadline(Date.now() + LOCK_GRACE_MS);
        }}
        onLogout={logout}
      />
      <div className="app-main">
        <Header
          role={role}
          pageTitle={
            showAccount
              ? "Account settings"
              : consultationId
                ? "Consultation room"
                : role === "radiologist" && scheduleOpen
                  ? "My schedule"
                  : navByRole[role][activeNav].label
          }
          apiStatus={apiStatus}
          onMenu={() => setSidebarOpen(true)}
          onLockNow={() => {
            setSessionLocked(true);
            setLockDeadline(Date.now() + LOCK_GRACE_MS);
          }}
          notify={pushToast}
        />
        <main className="page" id="main-content" tabIndex={-1}>
          {showAccount ? (
            <AccountSettingsView role={role} profile={profile} profileError={profileError} onLogout={logout} />
          ) : consultationId ? (
            <VirtualReviewRoom
              sessionId={consultationId}
              role={role}
              onBack={() => setConsultationId(null)}
              notify={pushToast}
            />
          ) : role === "radiologist" && activeNav === 0 ? (
            <RadiologistView
              notify={pushToast}
              onEmergencyKeepAlive={setEmergencyKeepAlive}
              onUnsavedChange={setHasUnsavedWork}
              scheduleOpen={scheduleOpen}
              onCloseSchedule={closeSchedule}
              onOpenScheduledConsultation={setConsultationId}
              onOpenSchedule={openSchedule}
              apiStatus={apiStatus}
              onLogout={logout}
            />
          ) : activeNav > 0 ? (
            <SubWorkspaceView
              role={role}
              page={subPages[role][activeNav - 1]}
              notify={pushToast}
              onOpenConsultation={setConsultationId}
              service={serviceReadout(apiStatus)}
            />
          ) : (
            <>
              {role === "physician" && (
                <PhysicianView
                  notify={pushToast}
                  apiStatus={apiStatus}
                  onLogout={logout}
                />
              )}
              {role === "hod" && (
                <HodView
                  apiStatus={apiStatus}
                  notify={pushToast}
                  onLogout={logout}
                />
              )}
              {role === "it" && (
                <ItView
                  onLogout={logout}
                  onOpen={(index) => {
                    setActiveNav(index);
                    setSidebarOpen(false);
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>
      {sessionLocked && (
        <SessionLockOverlay
          role={role}
          profile={profile}
          deadline={lockDeadline}
          onUnlock={() => {
            if (SSO_START_URL) {
              window.location.assign(SSO_START_URL);
              return true;
            }
            logout();
            return true;
          }}
          onExpire={logout}
        />
      )}
      <AppToast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

function displayName(role: Role, profile: SessionProfile | null = null) {
  return profile?.display_name || profile?.full_name || profile?.username || roles[role].label;
}

function profileInitials(role: Role, profile: SessionProfile | null = null) {
  if (profile?.initials) return profile.initials;
  const initials = displayName(role, profile)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return initials || roles[role].initials;
}

function staffId(profile: SessionProfile | null = null) {
  return profile?.employee_id || "Employee ID unavailable";
}

function Sidebar({
  role,
  profile,
  profileError,
  activeNav,
  open,
  onNavigate,
  onClose,
  onOpenAccount,
  onLockNow,
  onLogout,
}: {
  role: Role;
  profile: SessionProfile | null;
  profileError: string;
  activeNav: number;
  open: boolean;
  onNavigate: (index: number) => void;
  onClose: () => void;
  onOpenAccount: () => void;
  onLockNow: () => void;
  onLogout: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <>
      {open && <button className="sidebar-scrim" aria-label="Close menu" onClick={onClose} />}
      <aside className={`sidebar ${open ? "open" : ""}`} aria-label="Primary workspace navigation">
        <div className="brand">
          <div className="brand-mark">
            <Icon name="brain" size={23} />
          </div>
          <div>
            <strong>
              UDA-<span>StrokeSeg</span>
            </strong>
            <small>AIS lesion segmentation</small>
          </div>
        </div>
        <div className="workspace-label">
          <span>Signed in as</span>
          <strong>{roles[role].label}</strong>
        </div>
        <nav className="side-nav" aria-label={`${roles[role].label} navigation`}>
          {navByRole[role].map((item, index) => (
            <button
              key={item.label}
              className={activeNav === index ? "active" : ""}
              onClick={() => {
                onNavigate(index);
                onClose();
              }}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
              {index === 0 && role === "it" && <i />}
            </button>
          ))}
        </nav>
        <div className="sketch-identity">
          <strong>{displayName(role, profile)}</strong>
          <span>{roles[role].label}</span>
          <span>{staffId(profile)}</span>
          {profileError && <span role="status">Directory profile unavailable</span>}
        </div>
        <button type="button" className="sketch-signout" onClick={onLogout}>
          Sign out
        </button>
        <div className="sidebar-user-wrap">
          <button
            type="button"
            className="sidebar-user"
            aria-label={`Account menu for ${roles[role].label}`}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((value) => !value)}
          >
            <span className="avatar">{profileInitials(role, profile)}</span>
            <span>
              <strong>{displayName(role, profile)}</strong>
              <small>{roles[role].label}</small>
            </span>
            <Icon name="more" size={18} />
          </button>
          {menuOpen && (
            <div className="account-menu" role="menu">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAccount();
                }}
              >
                <Icon name="settings" size={15} /> Account settings
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onLockNow();
                }}
              >
                <Icon name="lock" size={15} /> Lock session now
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onLogout();
                }}
              >
                <Icon name="logout" size={15} /> Sign out
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

function Header({
  role,
  pageTitle,
  apiStatus,
  onMenu,
  onLockNow,
  notify,
}: {
  role: Role;
  pageTitle: string;
  apiStatus: "offline" | "connecting" | "online";
  onMenu: () => void;
  onLockNow: () => void;
  notify: NotifyFn;
}) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<WorkspaceNotification[] | null>(null);
  const [notificationError, setNotificationError] = useState("");
  useEffect(() => {
    if (!notificationsOpen) return;
    let active = true;
    setNotifications(null);
    setNotificationError("");
    listNotifications()
      .then((items) => { if (active) setNotifications(items); })
      .catch(() => { if (active) setNotificationError("Could not load notifications."); });
    return () => { active = false; };
  }, [notificationsOpen]);
  const { tone: systemState, label: systemLabel, detail: systemDetail } = serviceReadout(apiStatus);
  return (
    <header className="topbar">
      <button className="menu-button" aria-label="Open menu" onClick={onMenu}>
        <Icon name="menu" />
      </button>
      <div className="topbar-title">
        <span>UDA-StrokeSeg / {roles[role].short}</span>
        <strong>{pageTitle}</strong>
      </div>
      <div
        className={`service-pill ${systemState === "ok" ? "" : systemState === "offline" ? "stopped" : systemState}`}
        tabIndex={0}
        title={systemDetail}
      >
        <i />
        <span role="status">{systemLabel}</span>
        <span className="sr-only">{systemDetail}</span>
      </div>
      <button className="icon-button" aria-label="Lock session now" onClick={onLockNow}>
        <Icon name="lock" size={18} />
      </button>
      <div className="notification-wrap">
        <button
          className="icon-button notification-button"
          aria-label="Notifications"
          aria-expanded={notificationsOpen}
          title="Notifications"
          onClick={() => setNotificationsOpen((value) => !value)}
        >
          <Icon name="bell" size={19} />
          {notifications?.some((item) => !item.read) && <span />}
        </button>
        {notificationsOpen && (
          <div className="notification-panel" role="dialog" aria-label="Notifications">
            <strong>Notifications</strong>
            {notificationError ? <p role="alert">{notificationError}</p> : notifications === null ? (
              <p role="status">Loading notifications…</p>
            ) : notifications.length ? (
              <ul className="notification-empty-hints">
                {notifications.map((item) => <li key={item.id}><b>{item.title}</b> {item.body}</li>)}
              </ul>
            ) : <p>No notifications.</p>}
            <button
              type="button"
              className="secondary-button small"
              onClick={() => setNotificationsOpen(false)}
            >
              Close
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

function displayCell(value: unknown, fallback = "—"): string {
  if (typeof value === "string" || typeof value === "number") {
    return String(value).trim() || fallback;
  }
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return fallback;
}

function displayDateCell(value: unknown): string {
  const raw = displayCell(value, "");
  if (!raw) return "—";
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? raw : date.toLocaleString();
}

function SubWorkspaceView({
  role,
  page,
  notify,
  onOpenConsultation,
  service,
}: {
  role: Role;
  page: SubPage;
  notify: NotifyFn;
  onOpenConsultation: (sessionId: string) => void;
  service: { tone: string; label: string; detail: string };
}) {
  const [query, setQuery] = useState("");
  const [lockedReport, setLockedReport] = useState<string[] | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [remoteData, setRemoteData] = useState<{ columns: string[]; rows: string[][] } | null>(null);
  const [remoteLoading, setRemoteLoading] = useState(false);
  const [remoteError, setRemoteError] = useState("");
  const isStudyPage = page.title === "Report" || (role === "physician" && page.title === "Cases");
  const {
    studies: signedStudyRecords,
    loading: signedLoading,
    error: signedError,
    reload: reloadSignedStudies,
  } = useStudies(true, isStudyPage && (role === "radiologist" || role === "physician"));
  const isConsultation = page.title.toLowerCase().includes("consultation");
  const supportedEndpointPage = [
    "Audit log",
    "Hospital directory",
    "Model registry",
    "Quarantine",
  ].includes(page.title);

  useEffect(() => {
    if (isStudyPage || !supportedEndpointPage) {
      setRemoteLoading(false);
      setRemoteError("");
      setRemoteData(null);
      return;
    }
    let active = true;
    setRemoteLoading(true);
    setRemoteError("");
    setRemoteData(null);

    const load = async () => {
      try {
        let data: { columns: string[]; rows: string[][] };
        if (page.title === "Audit log") {
          const records = await listAuditRecords<Record<string, unknown>>();
          data = {
            columns: ["Time", "Event", "Actor", "Resource", "Result"],
            rows: records.map((record) => [
              displayCell(record.ts),
              displayCell(record.event),
              displayCell(record.actor),
              displayCell(record.resource),
              displayCell(record.result),
            ]),
          };
        } else if (page.title === "Quarantine") {
          const records = await listQuarantineRecords<Record<string, unknown>>();
          data = {
            columns: ["Study", "Reason code", "Received", "Status"],
            rows: records.map((record) => [
              displayCell(record.study_id, displayCell(record.id)),
              displayCell(record.reason),
              displayDateCell(record.created_at),
              record.resolved_at ? "Resolved" : "Open",
            ]),
          };
        } else if (page.title === "Hospital directory") {
          const records = await listDirectoryUsers<Record<string, unknown>>();
          data = {
            columns: ["Name", "Employee ID", "Role", "Department", "Directory status"],
            rows: records.map((record) => [
              displayCell(record.display_name, displayCell(record.username)),
              displayCell(record.employee_id),
              displayCell(record.role),
              displayCell(record.department),
              record.is_active === true ? "Active" : "Inactive",
            ]),
          };
        } else {
          const records = await listModels<Record<string, unknown>>();
          data = {
            columns: ["Model", "Version", "Architecture", "Deployment status", "Deployed"],
            rows: records.map((record) => [
              displayCell(record.name),
              displayCell(record.version),
              displayCell(record.architecture),
              displayCell(record.deployment_status),
              displayDateCell(record.deployed_at),
            ]),
          };
        }
        if (active) setRemoteData(data);
      } catch (cause) {
        if (active) {
          setRemoteError(cause instanceof Error ? cause.message : "Could not load records from the API.");
        }
      } finally {
        if (active) setRemoteLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [isStudyPage, page.title, refreshKey, supportedEndpointPage]);

  const studyRows = page.title === "Report"
    ? signedStudyRecords.map((record) => [
        `RPT-${record.id}${record.report_version ? ` · v${record.report_version}` : ""}`,
        record.id,
        "Signed",
        displayDateCell(record.signed),
      ])
    : signedStudyRecords.map((record) => [
        record.id,
        displayCell(record.treatment, "Not recorded"),
        displayDateCell(record.signed),
        displayCell(record.signer, "Unknown"),
      ]);
  const columns = isStudyPage
    ? page.title === "Report"
     ? ["Report", "Study", "Status", "Signed"]
     : ["Study", "Treatment", "Signed", "Radiologist"]
    : remoteData?.columns ?? [];
  const sourceRows = isStudyPage ? studyRows : remoteData?.rows ?? [];
  const rows = sourceRows.filter((row) =>
    row.join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  const loading = isStudyPage ? signedLoading : remoteLoading;
  const error = isStudyPage ? signedError : remoteError;
  if (page.title === "Reviewer roster") {
    return <LiveReviewerRosterView service={service} />;
  }

  if (role === "hod" && page.title === "Assignment & escalation") {
    return (
      <>
        <StationBar title={page.title} context="Configuration is read-only until the hospital API exposes policy storage." service={service} />
        <section className="panel empty-state" role="status">
          <strong>Assignment policy is not available</strong>
          <p>Policy values are not stored in the connected database API, so this page does not display or save local sample settings.</p>
        </section>
      </>
    );
  }

  if (isConsultation) {
    return (
      <ConsultationLobby
        role={role}
        onOpenSession={onOpenConsultation}
        notify={notify}
        canStartEmergency={role === STANDING_CHAIR_ROLE}
      />
    );
  }

  if (page.title === "Report" && lockedReport) {
    const study = signedStudyRecords.find((item) => item.id === lockedReport[1]);
    const resolvedStudy = study ? mapLiveStudy(study) : null;
    return (
      <section className="panel locked-report">
        <button type="button" className="secondary-button" onClick={() => setLockedReport(null)}>
          Back to reports
        </button>
        <h2>{lockedReport[0]}</h2>
        <p className="locked-report-status">
          <Icon name="lock" size={14} /> Signed and final. Released {lockedReport[4]}. A correction is a new study.
        </p>
        <h3>Impression</h3>
        <p>{resolvedStudy ? impressionSentence(resolvedStudy) : "Signed impression is locked."}</p>
        <p>
          {resolvedStudy
            ? `${resolvedStudy.measurementAvailable ? `Released volume ${resolvedStudy.volume.toFixed(2)} mL. ` : ""}Signed by ${resolvedStudy.signer}.`
            : "The physician reads this impression. It cannot be edited here."}
        </p>
        <dl className="locked-report-facts">
          <div>
            <dt>Study</dt>
            <dd>{lockedReport[1]}</dd>
          </div>
          <div>
            <dt>Disposition</dt>
            <dd>{lockedReport[3]}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{lockedReport[2]}</dd>
          </div>
        </dl>
      </section>
    );
  }

  return (
    <>
      {role === "radiologist" ? (
        <PageIntro
          eyebrow={page.eyebrow}
          title={page.title}
          description={page.description}
        />
      ) : (
        <StationBar
          title={page.title}
          context={page.description}
          service={service}
        />
      )}
      <div className="workspace-boundary">
        <span className="workspace-role-icon">
          <Icon
            name={
              role === "radiologist"
                ? "brain"
                : role === "physician"
                  ? "activity"
                  : role === "hod"
                    ? "shield"
                    : "server"
            }
            size={17}
          />
        </span>
        <p>
          <strong>{roles[role].label}</strong>
          <span>Access limited to this role.</span>
        </p>
        <span className="access-badge">
          <Icon name="lock" size={13} /> Role enforced
        </span>
      </div>
      <section className="panel subpage-panel">
        {(isStudyPage || supportedEndpointPage) && (
          <div className="subpage-tools">
            <label className="search-field">
              <Icon name="search" size={17} />
              <input
                aria-label={`Search ${page.title}`}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Search ${page.title.toLowerCase()}...`}
              />
            </label>
            <span>{rows.length} records</span>
            <button
              className="secondary-button"
              disabled={loading}
              onClick={() => {
                if (isStudyPage) void reloadSignedStudies();
                else setRefreshKey((value) => value + 1);
              }}
            >
              <Icon name="refresh" size={15} /> Refresh
            </button>
          </div>
        )}
        {loading ? (
          <div className="subpage-empty" role="status">Loading records…</div>
        ) : error ? (
          <div className="subpage-empty" role="alert">
            <strong>Could not load {page.title.toLowerCase()}</strong>
            <span>{error}</span>
            <button
              className="secondary-button"
              onClick={() => {
                if (isStudyPage) void reloadSignedStudies();
                else setRefreshKey((value) => value + 1);
              }}
            >
              Retry
            </button>
          </div>
        ) : !isStudyPage && !supportedEndpointPage ? (
          <div className="subpage-empty" role="status">Data unavailable for this view.</div>
        ) : (
        <div className="subpage-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column} scope="col">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={`${row[0]}-${rowIndex}`}>
                  {row.map((cell, cellIndex) => (
                    <td
                      key={`${cell}-${cellIndex}`}
                      className={
                        cellIndex === 0
                          ? "primary-cell"
                          : [
                                "Active",
                                "Connected",
                                "Verified",
                                "Approved",
                                "200 OK",
                                "201",
                                "Current",
                              ].includes(cell)
                            ? "positive-cell"
                            : ["FAILED", "Pending", "Awaiting review", "Needs note"].includes(cell)
                              ? "attention-cell"
                              : ""
                      }
                    >
                      {cellIndex === 0 && page.title === "Report" ? (
                        <button
                          type="button"
                          className="table-link"
                          onClick={() => {
                            if (row[2] === "Signed") setLockedReport(row);
                          }}
                        >
                          {cell}
                        </button>
                      ) : (
                        /^(?:time|received|signed|updated|last (?:activity|backup|sync))$/i.test(columns[cellIndex] ?? "")
                          ? <span className="clinical-timestamp">{cell}</span>
                          : cell
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && (
            <div className="subpage-empty">
              <strong>{sourceRows.length ? "No matching records" : "No records available"}</strong>
              <span>
                {sourceRows.length
                  ? "Try a different search term."
                  : "The database returned no records for this view."}
              </span>
            </div>
          )}
        </div>
        )}
      </section>
    </>
  );
}

function LiveReviewerRosterView({
  service,
}: {
  service: { tone: string; label: string; detail: string };
}) {
  const [people, setPeople] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    void listDirectoryUsers<Record<string, unknown>>()
      .then((records) => {
        if (active) setPeople(records);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load the hospital directory.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const reviewers = people.filter((person) => /radiolog/i.test(displayCell(person.role, "")));
  const visible = reviewers.filter((person) =>
    [person.display_name, person.username, person.employee_id, person.department]
      .map((value) => displayCell(value, ""))
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  return (
    <>
      <StationBar
        title="Reviewer directory"
        context="Active radiologist accounts from the connected hospital directory. Shift schedules and assignment eligibility are not exposed by this API."
        service={service}
      />
      <section className="panel subpage-panel">
        <div className="subpage-tools">
          <label className="search-field">
            <Icon name="search" size={17} />
            <input
              aria-label="Search reviewers"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name or employee ID..."
            />
          </label>
          <span>{visible.length} radiologists</span>
          <button
            type="button"
            className="secondary-button"
            disabled={loading}
            onClick={() => setReloadKey((value) => value + 1)}
          >
            <Icon name="refresh" size={15} /> Refresh
          </button>
        </div>
        {loading ? (
          <div className="subpage-empty" role="status">Loading hospital directory…</div>
        ) : error ? (
          <div className="subpage-empty" role="alert">
            <strong>Could not load the hospital directory</strong>
            <span>{error}</span>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setReloadKey((value) => value + 1)}
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="subpage-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Reviewer</th>
                  <th scope="col">Employee ID</th>
                  <th scope="col">Department</th>
                  <th scope="col">Directory status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((person) => (
                  <tr key={displayCell(person.id, displayCell(person.username))}>
                    <td className="primary-cell">{displayCell(person.display_name, displayCell(person.username))}</td>
                    <td>{displayCell(person.employee_id)}</td>
                    <td>{displayCell(person.department)}</td>
                    <td>{person.is_active === true ? "Active" : "Inactive"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!visible.length && (
              <div className="subpage-empty">
                <strong>{reviewers.length ? "No matching reviewers" : "No radiologists in the directory"}</strong>
                <span>{reviewers.length ? "Try another search." : "The API returned no active radiologist accounts."}</span>
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
}

function PageIntro({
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
    <section className="page-intro">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children && <div className="intro-actions">{children}</div>}
    </section>
  );
}

function BackToLogin({ onLogout }: { onLogout: () => void }) {
  return (
    <button type="button" className="secondary-button back-login" onClick={onLogout}>
      <Icon name="arrow" size={16} />
      Back to sign in
    </button>
  );
}

function PagePager({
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

function StationBar({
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

const WORKLIST_PAGE_SIZE = 10;

function slaBand(seconds: number | null): "hot" | "warn" | "calm" | "none" {
  if (seconds === null) return "none";
  if (seconds < 30) return "hot";
  if (seconds < 60) return "warn";
  return "calm";
}

function formatCountdown(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

function RadiologistView({
  notify,
  onEmergencyKeepAlive,
  onUnsavedChange,
  scheduleOpen = false,
  onCloseSchedule,
  onOpenSchedule,
  onOpenScheduledConsultation,
  apiStatus,
  onLogout,
}: {
  notify: NotifyFn;
  onEmergencyKeepAlive: (active: boolean) => void;
  onUnsavedChange: (dirty: boolean) => void;
  scheduleOpen?: boolean;
  onCloseSchedule?: () => void;
  onOpenSchedule?: () => void;
  onOpenScheduledConsultation: (id: string) => void;
  apiStatus: "offline" | "connecting" | "online";
  onLogout: () => void;
}) {
  const { studies: studyRecords, loading, error, reload } = useStudies();
  const resolvedCases = useMemo(() => studyRecords.map(mapLiveStudy), [studyRecords]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"All" | CaseStatus>("All");
  const [sortBy, setSortBy] = useState<"urgency" | "arrival" | "volume">("urgency");
  const [page, setPage] = useState(1);
  const [previewId, setPreviewId] = useState("");
  const slaDeadlines = useRef(new Map<string, number>());
  const [, setSlaTick] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setSlaTick((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const remainingSeconds = (study: { id: string; sla: number; slaAvailable?: boolean }) => {
    if (!study.slaAvailable) return null;
    let deadline = slaDeadlines.current.get(study.id);
    if (deadline === undefined) {
      deadline = Date.now() + Math.max(0, study.sla) * 60 * 1000;
      slaDeadlines.current.set(study.id, deadline);
    }
    return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  };
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    return new URLSearchParams(window.location.search).get("study");
  });
  useEffect(() => {
    if (resolvedCases.length && !resolvedCases.some((study) => study.id === previewId)) {
      setPreviewId(resolvedCases[0].id);
    }
  }, [resolvedCases, previewId]);
  const selected = useMemo(
    () => resolvedCases.find((study) => study.id === selectedId) ?? null,
    [resolvedCases, selectedId],
  );
  useEffect(() => {
    onEmergencyKeepAlive(Boolean(selected && selected.status === "Critical"));
    return () => onEmergencyKeepAlive(false);
  }, [selected, onEmergencyKeepAlive]);
  const filtered = useMemo(() => {
    const urgencyRank: Record<CaseStatus, number> = { Critical: 0, Priority: 1, Routine: 2, Unknown: 3 };
    const list = resolvedCases.filter(
      (item) =>
        (filter === "All" || item.status === filter) &&
        `${item.id} ${item.patient}`.toLowerCase().includes(query.toLowerCase()),
    );
    return [...list].sort((a, b) => {
      if (sortBy === "volume") return b.volume - a.volume;
      if (sortBy === "arrival") return a.received.localeCompare(b.received);
      const aSla = a.slaAvailable ? a.sla : Number.MAX_SAFE_INTEGER;
      const bSla = b.slaAvailable ? b.sla : Number.MAX_SAFE_INTEGER;
      return urgencyRank[a.status] - urgencyRank[b.status] || aSla - bSla;
    });
  }, [resolvedCases, filter, query, sortBy]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / WORKLIST_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * WORKLIST_PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + WORKLIST_PAGE_SIZE);
  useEffect(() => {
    setPage(1);
  }, [query, filter, sortBy]);
  useEffect(() => {
    if (pageRows.length && !pageRows.some((study) => study.id === previewId)) {
      setPreviewId(pageRows[0].id);
    }
  }, [pageRows, previewId]);

  const preview = filtered.find((study) => study.id === previewId) ?? pageRows[0] ?? null;
  const service = serviceReadout(apiStatus);

  const openStudy = (study: StrokeCase) => {
    setSelectedId(study.id);
    const url = new URL(window.location.href);
    url.searchParams.set("study", study.id);
    window.history.replaceState({}, "", url);
  };

  const closeStudy = () => {
    onUnsavedChange(false);
    setSelectedId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("study");
    window.history.replaceState({}, "", url);
  };

  if (scheduleOpen) {
    return <RadiologistScheduleView onBack={() => onCloseSchedule?.()} onOpenConsultation={onOpenScheduledConsultation} />;
  }

  if (loading) {
    return (
      <>
        <StationBar title="Worklist" context="Loading studies from the hospital database." service={service} onBackToLogin={onLogout} />
        <div className="empty-state" role="status">Loading worklist…</div>
      </>
    );
  }
  if (error) {
    return (
      <>
        <StationBar title="Worklist" context="The database request did not complete." service={service} onBackToLogin={onLogout} />
        <div className="empty-state" role="alert">
          <strong>Could not load the worklist</strong>
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={() => void reload()}>Retry</button>
        </div>
      </>
    );
  }

  if (selected) {
    return (
      <CaseWorkspace
        key={selected.id}
        study={selected}
        onBack={closeStudy}
        notify={notify}
        onUnsavedChange={onUnsavedChange}
      />
    );
  }

  return (
    <>
      <div className="sketch-top">
        <div>
          <h1>Worklist</h1>
          <span className="sketch-muted">
            {resolvedCases.length} assigned {resolvedCases.length === 1 ? "study" : "studies"}
          </span>
        </div>
        <div className="sketch-top-actions">
          <button type="button" className="secondary-button my-schedule-button" onClick={() => onOpenSchedule?.()}>
            <Icon name="calendar" size={16} />
            My schedule
          </button>
          <span className={`engine-pill ${service.tone}`} role="status" title={service.detail}>
            <i /> {service.label}
          </span>
        </div>
      </div>
      <div className="sketch-worklist">
        <section className="panel worklist-panel" aria-label="Studies">
          <div className="sketch-tools">
            <input
              className="sketch-search"
              aria-label="Search study or patient ID"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search study or patient ID"
            />
            <div className="sketch-filters" role="group" aria-label="Filter by priority">
              {(["All", "Critical", "Priority", "Routine"] as const).map((item) => {
                const tone =
                  item === "Critical" ? "crit" : item === "Priority" ? "pri" : item === "Routine" ? "routine" : "all";
                return (
                  <button
                    key={item}
                    type="button"
                    className={`sketch-chip ${tone} ${filter === item ? "on" : ""}`}
                    aria-pressed={filter === item}
                    onClick={() => setFilter(item)}
                  >
                    {item !== "All" && <i />}
                    {item}
                  </button>
                );
              })}
            </div>
            <label className="sketch-sort">
              Sort by
              <select aria-label="Sort worklist" value={sortBy} onChange={(event) => setSortBy(event.target.value as typeof sortBy)}>
                <option value="urgency">Urgency</option>
                <option value="arrival">Arrival time</option>
                <option value="volume">Volume</option>
              </select>
            </label>
          </div>
          <div className="case-table worklist-scroll">
            <table className="worklist-table">
              <thead>
                <tr>
                  <th scope="col">Study</th>
                  <th scope="col">Status</th>
                  <th className="num" scope="col">Read within</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((study) => {
                  const remaining = remainingSeconds(study);
                  const band = slaBand(remaining);
                  return (
                    <tr
                      key={study.id}
                      className={preview?.id === study.id ? "is-preview" : undefined}
                      onClick={() => openStudy(study)}
                      onFocus={() => setPreviewId(study.id)}
                    >
                      <td className="study">
                        <button type="button" className="study-link data-figure" aria-label={`Open study ${study.id}`} onClick={(event) => {
                          event.stopPropagation();
                          openStudy(study);
                        }}>
                          {study.id}
                        </button>
                        <span className="study-meta">
                          <PriorityBadge status={study.status} />
                          <small>
                            <span className="patient-name">{study.patient}</span>
                            {study.age === null ? ", age unknown" : `, ${study.age}${sexInitial(study.sex)}`}
                          </small>
                        </span>
                      </td>
                      <td>
                        <span className={`workflow-chip ${study.workflow === "Draft saved" ? "draft" : study.workflow === "Received" ? "received" : "review"}`}>
                          {study.workflow}
                        </span>
                      </td>
                      <td className="num">
                        <strong className={`data-figure sla-${band}`}>
                          {remaining === null ? "—" : formatCountdown(remaining)}
                        </strong>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {pageCount > 1 && (
              <PagePager
                label="Study pages"
                page={currentPage}
                pageCount={pageCount}
                summary={`${pageStart + 1}–${pageStart + pageRows.length} of ${filtered.length}`}
                onPrev={() => setPage(currentPage - 1)}
                onNext={() => setPage(currentPage + 1)}
              />
            )}
            {!filtered.length && (
              <div className="empty-state">
                <strong>No matching studies</strong>
                <p>Try another study ID, or clear filters to see the full assigned queue.</p>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    setQuery("");
                    setFilter("All");
                  }}
                >
                  Clear search and filters
                </button>
              </div>
            )}
          </div>
        </section>
        <aside className="panel sketch-preview" aria-label="Selected study">
          {preview ? (
            <>
              <h2 className="data-figure">{preview.id}</h2>
              {!preview.seriesAvailable && <p className="sketch-muted">No imaging series available</p>}
              <div className="sketch-metrics">
                <div>
                  <span>Lesion volume</span>
                  <strong className={preview.volume ? "data-figure" : undefined}>
                    {!preview.measurementAvailable
                      ? "Unavailable"
                      : preview.volume > 0
                        ? `${preview.volume.toFixed(2)} mL`
                        : "Empty mask"}
                  </strong>
                </div>
                <div>
                  <span>NIHSS</span>
                  <strong className="data-figure">{preview.nihss || "—"}</strong>
                </div>
                <div>
                  <span>Territory</span>
                  <strong>{preview.measurementAvailable ? territoryPhrase(preview) : "Unavailable"}</strong>
                </div>
                <div>
                  <span>Onset</span>
                  <strong>
                    {preview.onset === "Unknown" ? "Unknown" : formatOnset(preview.onset)}
                  </strong>
                </div>
              </div>
              <div className="preview-action">
                <button className="sketch-btn block" onClick={() => openStudy(preview)}>
                  Start review
                </button>
              </div>
            </>
          ) : (
            <p className="sketch-muted">No study matches this filter.</p>
          )}
        </aside>
      </div>
    </>
  );
}

function PriorityBadge({ status }: { status: CaseStatus }) {
  return (
    <span className={`priority ${status === "Critical" ? "critical" : status === "Priority" ? "warning" : "normal"}`}>
      <i />
      {status}
    </span>
  );
}

function DashboardNotice({ state, name, emptyMessage, onRetry }: {
  state: DashboardData<unknown>;
  name: string;
  emptyMessage: string;
  onRetry: () => void;
}) {
  if (state.status === "success") return null;
  if (state.status === "error") {
    return (
      <div className="dashboard-notice" role="alert">
        <div>
          <strong>Could not load {name}</strong>
          <p>{state.message}</p>
        </div>
        <button type="button" className="secondary-button" onClick={onRetry}>Retry</button>
      </div>
    );
  }
  return (
    <p className="dashboard-notice" role="status">
      {state.status === "loading" ? `Loading ${name}…` : emptyMessage}
    </p>
  );
}

function DashboardMetrics({ figures }: { figures: ReadonlyArray<readonly [string, number]> }) {
  return (
    <section className="dashboard-metrics" aria-label="Overview metrics">
      <h2>Overview metrics</h2>
      <dl>
        {figures.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="data-figure">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const MASK_TOOL_HINTS: Record<string, string> = {
  Select: "Adjust window and level",
  Brush: "Add to the lesion mask",
  Eraser: "Remove from the lesion mask",
  Thresh: "Apply an intensity threshold within the brush",
  Compare: "Compare with the previous mask",
  Measure: "Measure lesion volume on this slice",
};
const NOTE_STATUS_LABEL = { draft: "Draft", editing: "Editing", verified: "Clinician verified" } as const;

function readSavedClinicalNote(study: StrokeCase & { clinicalNoteDraft?: string }) {
  let savedNote: string | null = null;
  try {
    const stored = window.localStorage.getItem(`clinical-note:${study.id}:radiologist-note`);
    if (stored?.trim()) savedNote = stored;
  } catch {
    /* Local drafts are best-effort. */
  }
  return savedNote ?? study.clinicalNoteDraft?.trim() ?? null;
}

function CaseWorkspace({
  study,
  onBack,
  notify,
  onUnsavedChange,
}: {
  study: LiveStudy;
  onBack: () => void;
  notify: NotifyFn;
  onUnsavedChange: (dirty: boolean) => void;
}) {
  const [maskSource, setMaskSource] = useState<MaskSource | null>(null);
  const [baselineMaskId, setBaselineMaskId] = useState<string | null>(null);
  const [referenceWorkingCopy, setReferenceWorkingCopy] = useState(false);
  const isReferenceMask = (maskSource?.type ?? study.maskType) === "DATASET_REFERENCE";
  const initialSuggestedText = study.maskType === "DATASET_REFERENCE" ? "" : study.suggestedNote ?? "";
  const savedNote = readSavedClinicalNote(study);
  const [seriesDepth, setSeriesDepth] = useState(study.seriesDepth ?? 73);
  const [slice, setSlice] = useState(() => Math.floor((study.seriesDepth ?? 73) / 2));
  const [activeSequence, setActiveSequence] = useState(0);
  const [layoutMode, setLayoutMode] = useState<"triple" | "single">("triple");
  const [overlay, setOverlay] = useState(true);
  const [overlayOpacity, setOverlayOpacity] = useState(80);
  const [heatmap, setHeatmap] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [railTool, setRailTool] = useState<MaskTool>("Select");
  const [liveVolume, setLiveVolume] = useState(study.volume);
  const [viewerReady, setViewerReady] = useState(false);
  const [maskHistory, setMaskHistory] = useState({ undo: false, redo: false });
  const [editing, setEditing] = useState(false);
  const [maskRevised, setMaskRevised] = useState(false);
  const [revisionReason, setRevisionReason] = useState("");
  const [savingRevision, setSavingRevision] = useState(false);
  const [signedReport, setSignedReport] = useState<Awaited<ReturnType<typeof signOffStudy>> | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const [note, setNote] = useState(savedNote ?? initialSuggestedText);
  const [noteStatus, setNoteStatus] = useState<keyof typeof NOTE_STATUS_LABEL>(
    savedNote && savedNote !== initialSuggestedText ? "editing" : "draft",
  );
  const [replaceDictationUsed, setReplaceDictationUsed] = useState(false);
  const [attestChecked, setAttestChecked] = useState(false);
  const [stepUp, setStepUp] = useState("");
  const [signOffError, setSignOffError] = useState("");
  const [releasing, setReleasing] = useState(false);
  const releasingRef = useRef(false);
  const [signOpen, setSignOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [holdBanner, setHoldBanner] = useState(false);
  const [dirtyMask, setDirtyMask] = useState(false);
  const leaveModalRef = useRef<HTMLDivElement>(null);
  const signModalRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<MaskViewerHandle>(null);
  useEffect(() => {
    setLiveVolume(study.volume);
  }, [study.volume]);

  const canEditMask = maskSource?.approvalStatus === "DRAFT" || (isReferenceMask && referenceWorkingCopy);
  const emptyMask = (viewerReady ? maskSource !== null : study.measurementAvailable) && liveVolume === 0;
  const hasVolume = viewerReady ? maskSource !== null : study.measurementAvailable;
  useFocusTrap(leaveOpen, leaveModalRef);
  useFocusTrap(signOpen, signModalRef);
  const studyDirty = dirtyMask || note !== initialSuggestedText;
  useEffect(() => {
    setHoldBanner(false);
  }, [studyDirty]);
  useEffect(() => {
    onUnsavedChange(studyDirty);
  }, [studyDirty, onUnsavedChange]);

  useEffect(() => {
    document.documentElement.classList.add("sketch-immersive");
    return () => document.documentElement.classList.remove("sketch-immersive");
  }, []);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (!target?.closest(".sketch-tools-rail, .viewer")) return;
      if (event.code === "Space") {
        event.preventDefault();
        setOverlay((value) => !value);
      }
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        setSlice((value) => Math.min(seriesDepth - 1, value + 1));
      }
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        setSlice((value) => Math.max(0, value - 1));
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [seriesDepth]);

  const undoMask = () => viewerRef.current?.undo();
  const redoMask = () => viewerRef.current?.redo();
  const resetMask = () => {
    viewerRef.current?.reset();
    setMaskRevised(false);
    setDirtyMask(false);
    setEditing(false);
    setRailTool("Select");
    notify("Mask reset to the version loaded when review began");
  };
  const saveRevision = async () => {
    if (!maskSource || !canEditMask) {
      notify("Load an editable mask before saving a revision.");
      return;
    }
    const snapshot = viewerRef.current?.getMaskSnapshots();
    if (!snapshot) {
      notify("The mask viewer is not ready. Try again after the image finishes loading.");
      return;
    }
    setSavingRevision(true);
    try {
      const saved = await saveMaskRevision({
        studyId: study.id,
        expectedParentMaskId: maskSource.maskId,
        createWorkingCopy: maskSource.type === "DATASET_REFERENCE",
        tool: railTool === "Eraser" || railTool === "Thresh" ? railTool : "Brush",
        revisionReason,
        mask: snapshot.finalMask,
        dimensions: snapshot.dimensions,
        voxelSpacingMm: snapshot.voxelSpacingMm,
      });
      viewerRef.current?.commitBaseline();
      setMaskSource({
        maskId: saved.mask_id,
        versionNo: saved.version_no,
        type: saved.mask_type,
        approvalStatus: saved.approval_status,
        parentType: saved.parent_mask_type,
      });
      setLiveVolume(saved.volume_ml);
      setDirtyMask(false);
      setEditing(false);
      setMaskRevised(true);
      setRevisionReason("");
      invalidateStudySeriesCache(study.id);
      notify(`${saved.version} saved to the database`);
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : "Could not save the mask revision.");
    } finally {
      setSavingRevision(false);
    }
  };
  const saveDraft = async () => {
    try {
      if (note.trim()) {
        window.localStorage.setItem(`clinical-note:${study.id}:radiologist-note`, note);
      }
    } catch {
      /* local draft persistence is best-effort */
    }
    try {
      await saveClinicalNote(study.id, note, "manual");
      notify("Clinical note saved");
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : "Could not save the note to the database.");
    }
  };

  const leaveStudy = () => {
    setLeaveOpen(false);
    onUnsavedChange(false);
    onBack();
  };

  const requestBack = () => {
    if (studyDirty) {
      setLeaveOpen(true);
      return;
    }
    leaveStudy();
  };

  const needsViewer = study.seriesAvailable;
  const referenceCopyPending = isReferenceMask && referenceWorkingCopy;
  const canOpenSign = Boolean(note.trim()) && (!needsViewer || viewerReady) && !referenceCopyPending;
  const dockStatus = !note.trim()
    ? "Add a clinical note before signing the report."
    : referenceCopyPending
      ? "Save or cancel the working copy before signing."
    : needsViewer && !viewerReady
      ? "Wait for the imaging viewer before signing."
      : "";
  const passwordReady = Boolean(stepUp.trim());
  const releaseReport = async () => {
    if (releasingRef.current || !canOpenSign || !passwordReady || !attestChecked) return;
    releasingRef.current = true;
    setReleasing(true);
    setSignOffError("");
    try {
      const snapshot = maskSource ? viewerRef.current?.getMaskSnapshots() : null;
      if (maskSource && (!snapshot || !baselineMaskId)) throw new Error("Wait for the mask snapshot before sign-off.");
      const masks = snapshot && baselineMaskId && maskSource
        ? { ...snapshot, baselineMaskId, sourceMaskId: maskSource.maskId }
        : undefined;
      const receipt = await signOffStudy({
        studyId: study.id,
        initialSuggestedText,
        finalClinicalNote: note,
        masks,
        replaceDictationUsed,
        password: stepUp,
      });
      setNoteStatus("verified");
      setSignedReport(receipt ?? {});
      onUnsavedChange(false);
      try {
        window.localStorage.removeItem(`clinical-note:${study.id}:radiologist-note`);
      } catch {
        /* Local draft cleanup is best-effort. */
      }
    } catch (cause) {
      setSignOffError(
        cause instanceof Error ? cause.message : "Could not sign the report. Check your connection and try again.",
      );
    } finally {
      releasingRef.current = false;
      setReleasing(false);
    }
  };

  if (signedReport) {
    const dice = signedReport.implicit_evaluation?.mask_dice_score;
    const volumeChange = signedReport.implicit_evaluation?.mask_volume_delta_ml;
    const baseline = signedReport.implicit_evaluation?.mask_comparison_baseline;
    const baselineLabel = !baseline || baseline === "REVIEW_START" ? "review start" : MASK_SOURCE_LABEL[baseline];
    return (
      <div className="success-screen">
        <span className="success-icon">
          <Icon name="check" size={30} />
        </span>
        <h1>Report released</h1>
        <p className="clinical-note-status verified">{NOTE_STATUS_LABEL.verified}</p>
        <p>Report for <span className="data-figure">{study.id}</span> is locked. Corrections require a new study.</p>
        <div className="success-meta">
          {signedReport.signer && <div>
            <span>Signed by</span>
            <strong>{signedReport.signer}</strong>
          </div>}
          <div>
            <span>Mask</span>
            <strong>{maskRevised ? "Revised" : "Initial"}</strong>
          </div>
          {signedReport.report_version && <div>
            <span>Report version</span>
            <strong className="data-figure">{signedReport.report_version}</strong>
          </div>}
          {dice != null && <div><span>Dice agreement with {baselineLabel}</span><strong className="data-figure">{dice.toFixed(3)}</strong></div>}
          {volumeChange != null && <div><span>Volume change from {baselineLabel}</span><strong className="data-figure">{volumeChange > 0 ? "+" : ""}{volumeChange.toFixed(2)} mL</strong></div>}
        </div>
        <button className="primary-button" onClick={onBack}>
          Return to worklist
        </button>
      </div>
    );
  }

  return (
    <div className="workspace sketch-studio">
      {studyDirty && !holdBanner && (
        <div className="unsaved-banner" role="status">
          <Icon name="alert" size={16} />
          <span>Unsaved changes on this study.</span>
          <button type="button" onClick={() => setHoldBanner(true)}>Stay</button>
          <button type="button" onClick={() => setLeaveOpen(true)}>Discard</button>
        </div>
      )}
      <header className="sketch-studio-bar">
        <h1 className="reading-study-id data-figure"><span className="sr-only">Reading station, study </span>{study.id}</h1>
        <PriorityBadge status={study.status} />
        <div className="studio-meta">
          <span>
            <span className="patient-name">{study.patient}</span>
            {study.age === null ? ", age unknown" : `, ${study.age}${sexInitial(study.sex)}`}
          </span>
          {study.slaAvailable && <span>Read within <span className="data-figure">{study.sla} min</span></span>}
        </div>
        <div className="studio-bar-actions">
          <button type="button" className="sketch-btn outline" onClick={requestBack}>
            ← Back to worklist
          </button>
          <button type="button" className="sketch-btn outline" onClick={() => setRequestOpen(true)}>
            Request consultation
          </button>
        </div>
      </header>
      <div className="viewer-layout">
        <div className="sketch-tools-rail" aria-label="Mask tools">
          {(["Select", "Brush", "Eraser"] as const).map((tool) => (
            <button
              key={tool}
              type="button"
              className={railTool === tool ? "on" : ""}
              aria-pressed={railTool === tool}
              disabled={tool !== "Select" && !canEditMask}
              title={MASK_TOOL_HINTS[tool]}
              onClick={() => {
                setRailTool(tool);
                setEditing(tool === "Brush" || tool === "Eraser");
              }}
            >
              {tool}
            </button>
          ))}
          <div className="rail-history">
            <button type="button" onClick={undoMask} disabled={!maskHistory.undo}>Undo</button>
            <button type="button" onClick={redoMask} disabled={!maskHistory.redo}>Redo</button>
          </div>
          <details className="rail-more">
            <summary>{railTool === "Thresh" ? "Threshold" : railTool === "Compare" || railTool === "Measure" ? railTool : "More"}</summary>
            <div className="rail-more-list">
              {(["Thresh", "Compare", "Measure"] as const).map((tool) => (
                <button
                  key={tool}
                  type="button"
                  className={railTool === tool ? "on" : ""}
                  aria-pressed={railTool === tool}
                  disabled={tool === "Thresh" && !canEditMask}
                  title={MASK_TOOL_HINTS[tool]}
                  onClick={() => {
                    setRailTool(tool);
                    setEditing(tool === "Thresh");
                  }}
                >
                  {tool === "Thresh" ? "Threshold" : tool}
                </button>
              ))}
              <button type="button" onClick={resetMask} disabled={!canEditMask}>Reset mask</button>
            </div>
          </details>
        </div>
        <section className="viewer">
          <div className="viewer-toolbar">
            <span className="viewer-sync-label">
              <Icon name="layers" size={14} /> Synchronized series
            </span>
            <span>
              Axial slice <span className="data-figure">{slice + 1}</span> of{" "}
              <span className="data-figure">{seriesDepth}</span>
            </span>
            <div className="viewport-layout-toggle" role="group" aria-label="Viewport layout">
              <button
                type="button"
                className={layoutMode === "triple" ? "active" : ""}
                aria-pressed={layoutMode === "triple"}
                onClick={() => setLayoutMode("triple")}
                title="Show DWI / ADC / FLAIR side by side"
              >
                1×3
              </button>
              <button
                type="button"
                className={layoutMode === "single" ? "active" : ""}
                aria-pressed={layoutMode === "single"}
                onClick={() => setLayoutMode("single")}
                title="Enlarge one sequence for mask editing"
              >
                1×1
              </button>
            </div>
            <div className="viewer-toggles">
              <label>
                <input
                  type="checkbox"
                  checked={overlay}
                  onChange={() => setOverlay(!overlay)}
                />{" "}
                {isReferenceMask ? "Reference mask" : "Mask"}
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={heatmap}
                  disabled={isReferenceMask || emptyMask}
                  onChange={() => setHeatmap(!heatmap)}
                />{" "}
                Initial mask extent
              </label>
              <label className="overlay-opacity">
                Overlay opacity
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={overlayOpacity}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={overlayOpacity}
                  aria-valuetext={`${overlayOpacity}%`}
                  onChange={(event) => setOverlayOpacity(Number(event.target.value))}
                />
                <span className="data-figure">{overlayOpacity}%</span>
              </label>
            </div>
            {heatmap && !isReferenceMask && (
              <div className="heatmap-legend" aria-label="Initial mask extent legend">
                <span><i className="mask-core" /> Initial mask</span>
                <span><i className="mask-rim" /> Adjacent voxels</span>
              </div>
            )}
          </div>
          <div
            className={`sequence-tabs${layoutMode === "single" ? " force-visible" : ""}`}
            role="tablist"
            aria-label="MRI sequence"
          >
            {["DWI", "ADC", "FLAIR"].map((sequence, index) => (
              <button
                key={sequence}
                type="button"
                role="tab"
                aria-selected={activeSequence === index}
                className={activeSequence === index ? "active" : ""}
                onClick={() => setActiveSequence(index)}
              >
                {sequence}
              </button>
            ))}
          </div>
          <Suspense
            fallback={
              <div className="scan-grid">
                <p className="cs-viewer-status">Opening DWI, ADC, and FLAIR.</p>
              </div>
            }
          >
            <CornerstoneMaskViewer
              ref={viewerRef}
              studyId={study.id}
              referenceWorkingCopy={referenceWorkingCopy}
              volumeMl={study.volume}
              side={study.side}
              territory={study.territory}
              clusters={study.clusters}
              tool={railTool}
              showMask={overlay}
              showHeatmap={heatmap && !emptyMask && !isReferenceMask}
              overlayOpacity={overlayOpacity}
              layout={layoutMode}
              activeSequence={activeSequence}
              slice={slice}
              onReady={() => setViewerReady(true)}
              onMaskSource={(source) => {
                setMaskSource(source);
                setBaselineMaskId(source?.maskId ?? null);
              }}
              onSliceChange={setSlice}
              onDepthChange={(nextDepth) => {
                setSeriesDepth(nextDepth);
                setSlice((prev) => (prev >= nextDepth ? Math.floor(nextDepth / 2) : prev));
              }}
              onMaskChange={({ volumeMl, dirty }) => {
                setLiveVolume(volumeMl);
                setDirtyMask(dirty);
              }}
              onHistoryChange={setMaskHistory}
            />
          </Suspense>
          <div className="slice-control">
            <button aria-label="Previous slice" onClick={() => setSlice(Math.max(0, slice - 1))}>
              −
            </button>
            <input
              aria-label="MRI slice"
              type="range"
              min={0}
              max={Math.max(0, seriesDepth - 1)}
              value={slice}
              onChange={(event) => setSlice(Number(event.target.value))}
            />
            <button
              aria-label="Next slice"
              onClick={() => setSlice(Math.min(seriesDepth - 1, slice + 1))}
            >
              +
            </button>
            <span>
              Slice <span className="data-figure">{slice + 1}</span>
            </span>
          </div>
          {maskSource?.type === "DATASET_REFERENCE" && !referenceWorkingCopy && (
            <button type="button" className="secondary-button" onClick={() => {
              setReferenceWorkingCopy(true);
              setRailTool("Brush");
              setEditing(true);
            }}>
              Create editable copy
            </button>
          )}
          {(editing || referenceCopyPending) && canEditMask && (
            <div className="edit-tools">
              <span>
                <Icon name="edit" size={15} /> Revision
              </span>
              <input
                aria-label="Reason for mask revision"
                value={revisionReason}
                onChange={(event) => setRevisionReason(event.target.value)}
                placeholder="Reason for revision (required)"
              />
              <button
                disabled={!revisionReason.trim() || savingRevision}
                onClick={() => void saveRevision()}
              >
                {savingRevision ? "Saving…" : referenceCopyPending ? "Save working copy" : "Save revision"}
              </button>
              <CtaHint show={!revisionReason.trim()}>
                Enter a revision reason to enable Save.
              </CtaHint>
              {referenceCopyPending && <button type="button" disabled={savingRevision} onClick={() => {
                resetMask();
                setReferenceWorkingCopy(false);
                setRevisionReason("");
              }}>Cancel working copy</button>}
            </div>
          )}
        </section>
        <aside className="clinical-panel">
          <div className="review-scroll">
            <div className="clinical-section patient-summary">
              <div className="section-title">
                <span>Case &amp; lesion summary</span>
                <span className="nihss-chip" title="National Institutes of Health Stroke Scale">
                  NIHSS {study.nihss ?? "—"}
                </span>
              </div>
              <dl className="summary-facts">
                <div>
                  <dt>Onset</dt>
                  <dd>{study.onset === "Unknown" ? "Unknown" : `${formatOnset(study.onset)} ago`}</dd>
                </div>
                <div>
                  <dt>Pre-stroke mRS</dt>
                  <dd>{study.mrs}</dd>
                </div>
                <div>
                  <dt>Scanner</dt>
                  <dd>{study.scanner ?? "Unavailable"}</dd>
                </div>
              </dl>
              {!emptyMask && (
                <dl className="clinical-facts" aria-label="Lesion measurements">
                  <div>
                    <dt>{referenceCopyPending ? "Working copy volume" : maskSource ? `${MASK_SOURCE_LABEL[maskSource.type]} volume` : "Total volume"}</dt>
                    <dd className={hasVolume ? "data-figure clinical-volume" : undefined}>
                      {hasVolume ? `${liveVolume.toFixed(2)} mL` : "Unavailable"}
                    </dd>
                  </div>
                  <div>
                    <dt>Clusters</dt>
                    <dd className={study.measurementAvailable ? "data-figure" : undefined}>
                      {study.measurementAvailable ? study.clusters : "Unavailable"}
                    </dd>
                  </div>
                  <div>
                    <dt>Laterality</dt>
                    <dd>{study.side.replace(" hemisphere", "")}</dd>
                  </div>
                  <div>
                    <dt>Territory</dt>
                    <dd>{territoryPhrase(study)}</dd>
                  </div>
                  <div>
                    <dt>QC</dt>
                    <dd>{study.qcStatus ?? "Unavailable"}</dd>
                  </div>
                </dl>
              )}
              {emptyMask && (
                <div className="ai-caution" role="status">
                  <Icon name="alert" size={17} />
                  <div>
                    <strong>Empty mask. Not a negative study.</strong>
                    <span>Review the full examination before signing.</span>
                  </div>
                </div>
              )}
              {study.missingInputs.some((item) => !item.startsWith("Empty mask")) && (
                <div className="missing-inputs" role="status">
                  <Icon name="alert" size={15} />
                  <div>
                    <strong>Unread or incomplete inputs</strong>
                    <ul>
                      {study.missingInputs
                        .filter((item) => !item.startsWith("Empty mask"))
                        .map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
            <div className="clinical-section studio-note">
              <div className="section-title note-title">
                <span>Clinical note</span>
                <span
                  className={`clinical-note-status ${noteStatus}`}
                  aria-live="polite"
                >
                  {NOTE_STATUS_LABEL[noteStatus]}
                </span>
              </div>
              {isReferenceMask && <p className="muted-line">ISLES-2022 reference annotation · read-only source</p>}
              {maskSource?.parentType === "DATASET_REFERENCE" && <p className="muted-line">Human revision derived from the ISLES-2022 reference.</p>}
              <ClinicalComposer
                label="Clinical note"
                hideLabel
                chrome="minimal"
                value={note}
                onChange={(value) => {
                  setNote(value);
                  setNoteStatus("editing");
                }}
                onDictationCommit={(mode) => {
                  setNoteStatus("editing");
                  if (mode === "replace") setReplaceDictationUsed(true);
                }}
                placeholder="Enter the imaging findings and impression"
                notify={notify}
                draftKey={`${study.id}:radiologist-note`}
                disabled={releasing}
              />
              {initialSuggestedText && (
                <CollapsibleSection title="Original suggestion">
                  <p>{initialSuggestedText}</p>
                </CollapsibleSection>
              )}
            </div>
          </div>
          <footer className="review-dock">
            <p className="review-dock-status" id="review-dock-status" role="status" hidden={!dockStatus}>
              {dockStatus}
            </p>
            <div className="review-dock-actions">
              <button type="button" className="secondary-button" onClick={saveDraft}>
                Save draft
              </button>
              <button
                type="button"
                className="primary-button"
                disabled={!canOpenSign}
                aria-describedby={dockStatus ? "review-dock-status" : undefined}
                onClick={() => {
                  setAttestChecked(false);
                  setStepUp("");
                  setSignOffError("");
                  setShowPassword(false);
                  setSignOpen(true);
                }}
              >
                <Icon name="lock" size={15} /> Sign and release report
              </button>
            </div>
          </footer>
        </aside>
      </div>
      {requestOpen && (
        <RequestConsultationDialog
          studyId={study.id}
          defaultUrgency={study.status === "Unknown" ? undefined : study.status}
          onClose={() => setRequestOpen(false)}
          notify={notify}
        />
      )}
      {signOpen && (
        <div className="modal-wrap">
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sign-dialog-title"
            ref={signModalRef}
            onKeyDown={(event) => {
              if (event.key === "Escape" && !releasing) setSignOpen(false);
            }}
          >
            <button type="button" className="modal-close" aria-label="Close sign-off" onClick={() => setSignOpen(false)} disabled={releasing}>
              <Icon name="x" />
            </button>
            <h2 id="sign-dialog-title">Sign and release report</h2>
            <p>
              The clinical note above will be released as the signed report.
            </p>
            <label className="confirm-check">
              <input
                type="checkbox"
                checked={attestChecked}
                disabled={releasing}
                onChange={(event) => setAttestChecked(event.target.checked)}
              />
              <span>I reviewed the available images and findings and confirm the clinical note.</span>
            </label>
            <label className="form-label">
              Current password
              <span className="password-input">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={stepUp}
                  onChange={(event) => setStepUp(event.target.value)}
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    {showPassword ? (
                      <path fill="none" stroke="currentColor" strokeWidth="2" d="M3 3l18 18M10.5 10.7A3 3 0 0 0 12 15a3 3 0 0 0 2.2-5M9.9 5.1A11 11 0 0 1 12 5c5 0 9.3 3.1 11 7a11.7 11.7 0 0 1-4.1 4.7M6.1 6.1C4 7.5 2.4 9.5 1 12c1.7 3.9 6 7 11 7 1.5 0 2.9-.3 4.2-.8" />
                    ) : (
                      <>
                        <path fill="none" stroke="currentColor" strokeWidth="2" d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
                        <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="2" />
                      </>
                    )}
                  </svg>
                </button>
              </span>
            </label>
            {signOffError && <p className="field-error" role="alert">{signOffError}</p>}
            <button
              className="primary-button full"
              disabled={!passwordReady || !attestChecked || releasing}
              aria-busy={releasing}
              onClick={releaseReport}
            >
              <Icon name="lock" size={15} /> {releasing ? "Releasing…" : "Sign and release report"}
            </button>
            <button className="secondary-button full" onClick={() => setSignOpen(false)} disabled={releasing}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {leaveOpen && (
        <div className="modal-wrap">
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-dialog-title"
            ref={leaveModalRef}
            onKeyDown={(event) => {
              if (event.key === "Escape") setLeaveOpen(false);
            }}
          >
            <button type="button" className="modal-close" aria-label="Close unsaved changes dialog" onClick={() => setLeaveOpen(false)}>
              <Icon name="x" />
            </button>
            <span className="modal-icon danger">
              <Icon name="alert" />
            </span>
            <span className="section-kicker">Unsaved work</span>
            <h2 id="leave-dialog-title">Leave without saving?</h2>
            <p>
              {dirtyMask ? "Mask edits may be lost. " : ""}
              Unsigned work is not released. A saved note stays on this browser as a local draft.
            </p>
            <button className="danger-button full" onClick={leaveStudy}>
              Discard and leave
            </button>
            <button className="secondary-button full" onClick={() => setLeaveOpen(false)}>
              Stay on study
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

type PhysicianCaseStatus = "Pending" | "Consulted" | "Decided";

const initialPhysicianStatus = (treatment: string): PhysicianCaseStatus =>
  treatment === "Decision pending" ? "Pending" : treatment === "Consulted" ? "Consulted" : "Decided";

const physicianStatusTone: Record<PhysicianCaseStatus, string> = {
  Pending: "warning",
  Consulted: "info",
  Decided: "neutral",
};

function formatOnset(onset: string) {
  const match = /^(\d+):(\d{2})$/.exec(onset);
  return match ? `${Number(match[1])}h ${match[2]}m` : onset;
}

function PhysicianView({
  notify,
  apiStatus,
  onLogout,
}: {
  notify: NotifyFn;
  apiStatus: "offline" | "connecting" | "online";
  onLogout: () => void;
}) {
  const { studies: signedStudyRecords, loading, error, reload } = useStudies(true);
  const resolvedSignedCases = useMemo(
    () => signedStudyRecords.map(mapLiveStudy),
    [signedStudyRecords],
  );
  const [selectedId, setSelectedId] = useState("");
  const [query, setQuery] = useState("");
  const [statuses, setStatuses] = useState<Record<string, PhysicianCaseStatus>>({});
  const [treatment, setTreatment] = useState("Not recorded");
  const [checks, setChecks] = useState({ onset: false, hemorrhage: false, contraindication: false });
  const [aiUsefulness, setAiUsefulness] = useState(0);
  const [feedbackNote, setFeedbackNote] = useState("");
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");
  const [seriesDepth, setSeriesDepth] = useState<number | null>(null);
  const [slice, setSlice] = useState(0);
  const [activeSequence, setActiveSequence] = useState(0);
  const [overlay, setOverlay] = useState(true);
  const selected = resolvedSignedCases.find((item) => item.id === selectedId) ?? resolvedSignedCases[0];

  useEffect(() => {
    setStatuses((current) => ({
      ...current,
      ...Object.fromEntries(
        resolvedSignedCases.map((item) => [
          item.id,
          current[item.id] ?? initialPhysicianStatus(item.treatment || "Decision pending"),
        ]),
      ),
    }));
  }, [resolvedSignedCases]);

  useEffect(() => {
    if (!selected) return;
    setSeriesDepth(selected.seriesDepth ?? null);
    setSlice(0);
    setTreatment(selected.treatment || "Not recorded");
  }, [selected?.id, selected?.seriesDepth]);

  const selectCase = (item: LiveStudy) => {
    if (item.id === selected?.id) return;
    setSelectedId(item.id);
    setTreatment("Not recorded");
    setChecks({ onset: false, hemorrhage: false, contraindication: false });
    setAiUsefulness(0);
    setFeedbackNote("");
  };

  const visibleCases = resolvedSignedCases.filter((item) =>
    `${item.id} ${item.patient} ${item.signer}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const service = serviceReadout(apiStatus);

  if (loading) {
    return (
      <>
        <StationBar title="Signed-off studies" context="Loading released reports from the database." service={service} onBackToLogin={onLogout} />
        <div className="empty-state" role="status">Loading signed-off studies…</div>
      </>
    );
  }
  if (error) {
    return (
      <>
        <StationBar title="Signed-off studies" context="The database request did not complete." service={service} onBackToLogin={onLogout} />
        <div className="empty-state" role="alert">
          <strong>Could not load signed-off studies</strong>
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={() => void reload()}>Retry</button>
        </div>
      </>
    );
  }
  if (!selected) {
    return (
      <>
        <StationBar title="Signed-off studies" context="Released reports from the database." service={service} onBackToLogin={onLogout} />
        <div className="empty-state">
          <strong>No signed-off studies are available</strong>
          <p>Reports appear here after they are signed and stored in the database.</p>
          <button type="button" className="secondary-button" onClick={() => void reload()}>Refresh</button>
        </div>
      </>
    );
  }

  return (
    <>
      <StationBar
        title="Radiology reports"
        context="Review released findings."
        service={service}
        onBackToLogin={onLogout}
      />
      <div className="physician-layout sketch-physician">
        <section className="panel result-list">
          <div className="panel-head compact">
            <div>
              <h2>Available reports</h2>
            </div>
            <button
              className="icon-button"
              aria-label="Refresh released studies"
              onClick={() => void reload()}
            >
              <Icon name="refresh" size={16} />
            </button>
          </div>
          <label className="search-field full-width">
            <Icon name="search" size={16} />
            <input
              aria-label="Search released studies"
              placeholder="Search by study ID or signer…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <div className="signed-list">
            {visibleCases.map((item) => (
              <button
                key={item.id}
                className={selected.id === item.id ? "active" : ""}
                aria-current={selected.id === item.id ? "true" : undefined}
                onClick={() => selectCase(item)}
              >
                <span className="report-list-identity">
                  <strong className="data-figure">{item.id}</strong>
                  <small>
                    {item.signer}
                    {item.signed && <> · <span className="clinical-timestamp">{displayDateCell(item.signed)}</span></>}
                  </small>
                </span>
                <span className={`chip ${physicianStatusTone[statuses[item.id]]}`}>
                  {statuses[item.id] ?? initialPhysicianStatus(item.treatment || "Decision pending")}
                </span>
                <Icon name="chevron" size={15} />
              </button>
            ))}
            {!visibleCases.length && <p className="muted-line">No released studies match “{query}”.</p>}
          </div>
        </section>
        <section className="panel result-detail">
          <div className="result-header">
            <div>
              <span className="verified-badge">
                <Icon name="shield" size={14} /> Signed report
              </span>
              <h2 className="data-figure">{selected.id}</h2>
              <p>{patientLine(selected.patient, selected.age, selected.sex)}</p>
            </div>
          </div>
          <dl className="clinical-facts" aria-label="Verified measurements">
            <div>
              <dt>Lesion volume</dt>
              <dd className={selected.measurementAvailable ? "data-figure clinical-volume" : undefined}>
                {selected.measurementAvailable ? `${selected.volume.toFixed(2)} mL` : "Unavailable"}
              </dd>
            </div>
            <div>
              <dt>NIHSS</dt>
              <dd className={selected.nihss ? "data-figure" : undefined}>{selected.nihss || "—"}</dd>
            </div>
            <div>
              <dt>Onset</dt>
              <dd>{selected.onset === "Unknown" ? "Unknown" : formatOnset(selected.onset)}</dd>
            </div>
            <div>
              <dt>Clusters</dt>
              <dd className={selected.measurementAvailable ? "data-figure" : undefined}>
                {selected.measurementAvailable ? selected.clusters : "Unavailable"}
              </dd>
            </div>
          </dl>
          <div className="clinical-banner">
            <span>
              <Icon name="activity" size={18} />
            </span>
            <div>
              <small>Radiology impression</small>
              <strong>{impressionSentence(selected)}</strong>
            </div>
          </div>
          <div className="physician-viewer">
            <div className="panel-head compact">
              <div>
                <h3>Slice <span className="data-figure">{slice + 1}{seriesDepth ? ` / ${seriesDepth}` : ""}</span></h3>
              </div>
              <label className="viewer-toggles">
                <input
                  type="checkbox"
                  checked={overlay && selected.hasSignedMask}
                  disabled={!selected.hasSignedMask}
                  onChange={() => setOverlay((value) => !value)}
                />{" "}
                Final mask
              </label>
            </div>
            <div className="sequence-tabs" role="tablist" aria-label="MRI sequence">
              {["DWI", "ADC", "FLAIR"].map((sequence, index) => (
                <button
                  key={sequence}
                  type="button"
                  role="tab"
                  aria-selected={activeSequence === index}
                  className={activeSequence === index ? "active" : ""}
                  onClick={() => setActiveSequence(index)}
                >
                  {sequence}
                </button>
              ))}
            </div>
            {selected.seriesAvailable ? <Suspense
              fallback={
                <div className="scan-grid">
                  <p className="cs-viewer-status">Loading DWI, ADC, and FLAIR…</p>
                </div>
              }
            >
              <CornerstoneMaskViewer
                key={selected.id}
                studyId={selected.id}
                signed
                volumeMl={selected.volume}
                side={selected.side}
                territory={selected.territory}
                clusters={selected.clusters}
                tool="Select"
                showMask={overlay && selected.hasSignedMask}
                showHeatmap={false}
                overlayOpacity={80}
                layout="triple"
                activeSequence={activeSequence}
                slice={slice}
                onSliceChange={setSlice}
                onDepthChange={(nextDepth) => {
                  setSeriesDepth(nextDepth);
                  setSlice((prev) => (prev >= nextDepth ? Math.floor(nextDepth / 2) : prev));
                }}
                onMaskChange={() => {}}
                onHistoryChange={() => {}}
              />
            </Suspense> : (
              <div className="empty-state" role="status">
                <strong>Imaging series are not linked to stored files</strong>
                <p>The report is available, but this study has no readable series in the database.</p>
              </div>
            )}
            <div className="slice-control">
              <button aria-label="Previous slice" onClick={() => setSlice(Math.max(0, slice - 1))}>
                −
              </button>
              <input
                aria-label="MRI slice"
                type="range"
                min={0}
                max={Math.max(0, (seriesDepth ?? 1) - 1)}
                value={slice}
                disabled={!seriesDepth}
                onChange={(event) => setSlice(Number(event.target.value))}
              />
              <button
                aria-label="Next slice"
                onClick={() => setSlice(Math.min((seriesDepth ?? 1) - 1, slice + 1))}
                disabled={!seriesDepth}
              >
                +
              </button>
              <span>Mask editing disabled</span>
            </div>
          </div>
          <div className="signer-row">
            <span className="avatar">
              {selected.signer
                .split(" ")
                .slice(-2)
                .map((word) => word[0])
                .join("")}
            </span>
            <div>
              <small>Signed by</small>
              <strong>{selected.signer}</strong>
            </div>
            <div>
              <small>Released</small>
              <strong>{selected.signed || "Date not recorded"}</strong>
            </div>
            <div>
              <small>Report</small>
              <strong>Version unavailable</strong>
            </div>
            <span className="immutable">
              <Icon name="lock" size={14} /> Locked
            </span>
          </div>
          <div className="treatment-section">
            <div>
              <h3>Treatment decision</h3>
            </div>
            <div className="treatment-checks" role="group" aria-label="Eligibility you confirmed">
              <label>
                <input
                  type="checkbox"
                  checked={checks.onset}
                  onChange={(event) => setChecks({ ...checks, onset: event.target.checked })}
                />{" "}
                Onset within 4.5 hours
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={checks.hemorrhage}
                  onChange={(event) => setChecks({ ...checks, hemorrhage: event.target.checked })}
                />{" "}
                No hemorrhage identified
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={checks.contraindication}
                  onChange={(event) =>
                    setChecks({ ...checks, contraindication: event.target.checked })
                  }
                />{" "}
                Contraindication identified
              </label>
            </div>
            <div className="treatment-options" role="radiogroup" aria-label="Treatment decision">
              {["Thrombolysis", "Thrombectomy", "Conservative care"].map((item) => (
                <button
                  type="button"
                  role="radio"
                  aria-checked={treatment === item}
                  className={treatment === item ? "active" : ""}
                  onClick={() => setTreatment(item)}
                  key={item}
                >
                  <span>{treatment === item && <Icon name="check" size={13} />}</span>
                  {item}
                </button>
              ))}
            </div>
            <div className="ai-usefulness">
              <span id="ai-usefulness-label">How useful was the system suggestion? (optional)</span>
              <div role="radiogroup" aria-labelledby="ai-usefulness-label">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <button
                    type="button"
                    key={rating}
                    role="radio"
                    aria-checked={aiUsefulness === rating}
                    className={aiUsefulness === rating ? "active" : ""}
                    onClick={() => setAiUsefulness(aiUsefulness === rating ? 0 : rating)}
                  >
                    {rating}
                  </button>
                ))}
              </div>
              <small>1 = not useful, 5 = essential</small>
            </div>
            <ClinicalComposer
              label="Clinical feedback note"
              value={feedbackNote}
              onChange={setFeedbackNote}
              placeholder="Type a care note or use the microphone…"
              notify={notify}
              draftKey={`${selected.id}:physician-feedback`}
              syncStudyNote={false}
            />
            <button
              className="primary-button"
              disabled={!feedbackNote.trim() || feedbackSaving}
              onClick={async () => {
                setFeedbackSaving(true);
                setFeedbackError("");
                try {
                  await savePhysicianFeedback(
                    selected.id,
                    feedbackNote,
                    treatment !== "Not recorded" ? treatment : undefined,
                    aiUsefulness || undefined,
                  );
                  setStatuses((prev) => ({
                    ...prev,
                    [selected.id]: treatment !== "Not recorded" ? "Decided" : prev[selected.id] ?? "Consulted",
                  }));
                  notify("Clinical feedback saved to the database");
                } catch (cause) {
                  const message = cause instanceof Error ? cause.message : "Could not save feedback.";
                  setFeedbackError(message);
                  notify(`Could not save clinical feedback: ${message}`);
                } finally {
                  setFeedbackSaving(false);
                }
              }}
            >
              {feedbackSaving ? "Saving…" : "Save clinical feedback"}
            </button>
            {feedbackError && <p className="error-line" role="alert">{feedbackError}</p>}
            <CtaHint show={!feedbackNote.trim()}>
              Enter feedback text to enable save. Auto-save also keeps a local draft.
            </CtaHint>
          </div>
        </section>
      </div>
    </>
  );
}

type HodCaseProgress = "waiting" | "in_progress" | "overdue";
type HodTimeRange = "shift" | "24h" | "7d";

type HodOverviewCase = {
  id: string;
  progress: HodCaseProgress;
  assignee: string;
  sla_min: number | null;
  received: string;
  priority: CaseStatus | null;
};

type GovernanceOverview = {
  metrics: {
    waiting: number;
    in_progress: number;
    overdue: number;
    active_cases: number;
    active_readers: number;
    feedback_count: number;
    mean_clinical_utility: number | null;
  };
  cases: HodOverviewCase[];
  fallback_queue: { study_id: string; assignee: string; reason: string }[];
  roster: { staffId: string; name: string; openCases: number; status: string }[];
};

type AssignmentMode = "workload" | "round_robin";
type AssignmentPolicy = {
  mode: AssignmentMode;
  escalateAfter: 5 | 10 | 15 | 20;
  notify: "next_reader" | "shift_lead" | "hod";
};

const defaultAssignmentPolicy: AssignmentPolicy = {
  mode: "workload",
  escalateAfter: 15,
  notify: "next_reader",
};

const assignmentModeLabel: Record<AssignmentMode, string> = {
  workload: "Workload-based",
  round_robin: "Round-robin",
};

const notifyLabel: Record<AssignmentPolicy["notify"], string> = {
  next_reader: "Next eligible reader",
  shift_lead: "Shift lead",
  hod: "Head of Department",
};

type FallbackItem = { id: string; reason: string; tone: "critical" | "warning" };

function slaReadout(minutes: number | null) {
  if (minutes === null) return "Not recorded";
  if (minutes < 0) return `${Math.abs(minutes)} min over`;
  return `${minutes} min left`;
}

function breachedRoutine(item: HodOverviewCase) {
  return item.progress === "overdue" && (item.priority === "Routine" || item.priority === "Unknown" || !item.priority);
}

function emptyGovernance(overview: GovernanceOverview) {
  return overview.metrics.active_cases === 0 && overview.cases.length === 0 && overview.fallback_queue.length === 0;
}

function HodView({
  apiStatus,
  notify,
  onLogout,
}: {
  apiStatus: "offline" | "connecting" | "online";
  notify: NotifyFn;
  onLogout: () => void;
}) {
  const [timeRange, setTimeRange] = useState<HodTimeRange>("shift");
  const [progressFilter, setProgressFilter] = useState<"All" | HodCaseProgress>("All");
  const [doctorFilter, setDoctorFilter] = useState("All");
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [confirmCase, setConfirmCase] = useState<HodOverviewCase | null>(null);
  const [nextDoctor, setNextDoctor] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [oversightPage, setOversightPage] = useState(1);
  const [busyKey, setBusyKey] = useState("");
  const confirmRef = useRef<HTMLDivElement>(null);
  useFocusTrap(Boolean(confirmCase), confirmRef);
  const load = useCallback(() => fetchOversight<GovernanceOverview>({ time_range: timeRange }), [timeRange]);
  const { state, reload } = useDashboardData(load, emptyGovernance);
  const overview = "data" in state ? state.data : null;

  const roster = overview?.roster ?? [];
  const onShift = roster;
  const queue: FallbackItem[] = (overview?.fallback_queue ?? []).map((item) => ({
    id: item.study_id,
    reason: item.reason,
    tone: /timeout|overdue|sla/i.test(item.reason) ? "critical" : "warning",
  }));
  const maxLoad = Math.max(1, ...roster.map((person) => person.openCases));

  const doctorOptions = useMemo(
    () => ["All", ...roster.map((person) => person.name), "Unassigned"],
    [roster],
  );

  const inRange = overview?.cases ?? [];
  const byDoctor = useMemo(
    () => inRange.filter((item) => doctorFilter === "All" || item.assignee === doctorFilter),
    [inRange, doctorFilter],
  );
  const filteredOversight = useMemo(() => {
    const matched = byDoctor.filter((item) => progressFilter === "All" || item.progress === progressFilter);
    const overdue = matched.filter((item) => item.progress === "overdue");
    const rest = matched.filter((item) => item.progress !== "overdue");
    return [...overdue, ...rest];
  }, [byDoctor, progressFilter]);
  const oversightPageCount = Math.max(1, Math.ceil(filteredOversight.length / WORKLIST_PAGE_SIZE));
  const oversightCurrentPage = Math.min(oversightPage, oversightPageCount);
  const oversightStart = (oversightCurrentPage - 1) * WORKLIST_PAGE_SIZE;
  const oversightRows = filteredOversight.slice(oversightStart, oversightStart + WORKLIST_PAGE_SIZE);
  useEffect(() => {
    setOversightPage(1);
  }, [timeRange, progressFilter, doctorFilter]);
  const progressCounts = useMemo(() => {
    const base = { waiting: 0, in_progress: 0, overdue: 0 };
    for (const item of byDoctor) base[item.progress] += 1;
    return base;
  }, [byDoctor]);

  const progressLabel = (progress: HodCaseProgress) =>
    progress === "waiting" ? "Waiting" : progress === "in_progress" ? "In progress" : "Overdue";

  const reassign = async (item: FallbackItem) => {
    const assignee = picked[item.id];
    if (!assignee) return;
    setBusyKey(item.id);
    try {
      await reassignFallback(item.id, assignee);
      setPicked((current) => ({ ...current, [item.id]: "" }));
      notify(`${item.id} reassigned to ${assignee}`);
      reload();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Reassignment failed.";
      notify(`Could not reassign study: ${message}`);
    } finally {
      setBusyKey("");
    }
  };

  const confirmReassign = async () => {
    if (!confirmCase) return;
    const assignee = nextDoctor;
    if (!assignee || assignee === confirmCase.assignee) return;
    setBusyKey(confirmCase.id);
    setConfirmError("");
    try {
      await reassignFallback(confirmCase.id, assignee);
      setNextDoctor("");
      notify(`${confirmCase.id} reassigned to ${assignee}`);
      setConfirmCase(null);
      reload();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Reassignment failed.";
      setConfirmError(message);
      notify(`Could not reassign study: ${message}`);
    } finally {
      setBusyKey("");
    }
  };

  const service = serviceReadout(apiStatus);

  return (
    <div className="role-dashboard" data-state={state.status}>
      <StationBar
        title="Overview and assignment"
        context="Study workload and active radiologist directory from the hospital database."
        service={service}
        onBackToLogin={onLogout}
      >
        <div className="hod-time-select" role="group" aria-label="Time range">
          {(
            [
              ["shift", "This shift"],
              ["24h", "Past 24 hours"],
              ["7d", "Past 7 days"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={timeRange === value}
              className={timeRange === value ? "active" : ""}
              onClick={() => setTimeRange(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </StationBar>
      <DashboardNotice state={state} name="governance data" emptyMessage="No active studies in this time range." onRetry={reload} />
      {overview && (
        <>
          <section className="panel fallback-panel dashboard-priority" aria-labelledby="fallback-title">
            <div className="panel-head compact">
              <div>
                <h2 id="fallback-title">Emergency fallback queue</h2>
              </div>
              <span className={`chip ${queue.length ? "critical" : "neutral"}`}>
                {queue.length ? `${queue.length} waiting` : "Queue clear"}
              </span>
            </div>
            {queue.length ? (
              <ul className="fallback-list" role="list">
                {queue.map((item) => (
                  <li key={item.id}>
                    <strong className="data-figure">{item.id}</strong>
                    <div><span className={`chip ${item.tone}`}>{item.reason}</span></div>
                    <div className="fallback-assign">
                      <select
                        aria-label={`Assign ${item.id} to an active radiologist`}
                        value={picked[item.id] ?? ""}
                        onChange={(event) =>
                          setPicked((current) => ({ ...current, [item.id]: event.target.value }))
                        }
                      >
                        <option value="">Select reader</option>
                        {onShift.map((person) => (
                          <option key={person.staffId} value={person.name}>
                            {person.name} · {person.openCases} active
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="secondary-button"
                        disabled={!picked[item.id] || busyKey === item.id}
                        onClick={() => reassign(item)}
                      >
                        {busyKey === item.id ? "Assigning…" : "Reassign"}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="empty-state">
                <strong>Fallback queue is clear</strong>
                <p>No unassigned overdue studies were returned by the database.</p>
              </div>
            )}
          </section>
          <DashboardMetrics figures={[
            ["Active studies", overview.metrics.active_cases],
            ["Waiting for review", overview.metrics.waiting],
            ["Active radiologists", overview.metrics.active_readers],
          ]} />
          <div className="hod-split">
            <div className="hod-split-main">
              <section className="panel oversight-panel">
                <div className="panel-head compact">
                  <div>
                    <h2>Active case progress</h2>
                  </div>
                  <span className={overview.metrics.overdue > 0 ? "dashboard-attention" : "muted-line"}>
                    {overview.metrics.overdue > 0 ? `${overview.metrics.overdue} overdue` : "Current time range"}
                  </span>
                </div>
                <div className="table-tools hod-filters">
                  <div className="filter-tabs" role="group" aria-label="Case status">
                    {(
                      [
                        ["All", "All", byDoctor.length],
                        ["waiting", "Waiting", progressCounts.waiting],
                        ["in_progress", "In progress", progressCounts.in_progress],
                        ["overdue", "Overdue", progressCounts.overdue],
                      ] as const
                    ).map(([value, label, count]) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={progressFilter === value}
                        className={progressFilter === value ? "active" : ""}
                        onClick={() => setProgressFilter(value)}
                      >
                        {label}
                        <span>{count}</span>
                      </button>
                    ))}
                  </div>
                  <label className="hod-doctor-filter">
                    Responsible doctor
                    <select
                      aria-label="Filter by responsible doctor"
                      value={doctorFilter}
                      onChange={(event) => setDoctorFilter(event.target.value)}
                    >
                      {doctorOptions.map((name) => (
                        <option key={name} value={name}>
                          {name === "All" ? "All doctors" : name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {filteredOversight.length > 0 && (
                  <div className="case-table oversight-scroll">
                    <table className="worklist-table">
                      <caption className="sr-only">Overdue studies are listed first in this time range.</caption>
                      <colgroup>
                        <col className="col-priority" />
                        <col className="col-study" />
                        <col className="col-status" />
                        <col className="col-doctor" />
                        <col className="col-received" />
                        <col className="col-sla" />
                        <col className="col-reassign" />
                      </colgroup>
                      <thead>
                        <tr>
                          <th scope="col">Priority</th>
                          <th scope="col">Study</th>
                          <th scope="col">Status</th>
                          <th scope="col">Responsible doctor</th>
                          <th scope="col">Received</th>
                          <th scope="col">SLA</th>
                          <th scope="col">Reassign</th>
                        </tr>
                      </thead>
                      <tbody>
                        {oversightRows.map((item) => (
                            <tr key={item.id} className={item.progress === "overdue" ? "is-overdue" : undefined}>
                              <td>
                                {breachedRoutine(item) ? (
                                  <span className="priority overdue-label">Overdue</span>
                                ) : item.priority && item.priority !== "Unknown" ? (
                                  <PriorityBadge status={item.priority} />
                                ) : (
                                  "Not set"
                                )}
                              </td>
                              <td>
                                <strong className="data-figure">{item.id}</strong>
                              </td>
                              <td>
                                <span className={`progress-pill ${item.progress}`}>
                                  {progressLabel(item.progress)}
                                </span>
                              </td>
                              <td title={item.assignee}>{item.assignee}</td>
                              <td className="received-stamp">{item.received}</td>
                              <td>
                                <span className={`sla ${(item.sla_min ?? Infinity) <= 20 ? "urgent" : ""}`}>
                                  <Icon name="clock" size={14} /> {slaReadout(item.sla_min)}
                                </span>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="primary-button"
                                  disabled={Boolean(busyKey)}
                                  onClick={() => {
                                    setNextDoctor("");
                                    setConfirmError("");
                                    setConfirmCase(item);
                                  }}
                                >
                                  Reassign
                                </button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {oversightPageCount > 1 && (
                  <PagePager
                    label="Oversight pages"
                    page={oversightCurrentPage}
                    pageCount={oversightPageCount}
                    summary={`${oversightStart + 1}–${oversightStart + oversightRows.length} of ${filteredOversight.length}`}
                    onPrev={() => setOversightPage(oversightCurrentPage - 1)}
                    onNext={() => setOversightPage(oversightCurrentPage + 1)}
                  />
                )}
                {!filteredOversight.length && (
                  <div className="empty-state">
                    <strong>{inRange.length ? "No cases match these filters" : "No active cases in this time range"}</strong>
                    <p>Widen the time range or clear status / doctor filters.</p>
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => {
                        setProgressFilter("All");
                        setDoctorFilter("All");
                        setTimeRange("7d");
                      }}
                    >
                      Reset filters
                    </button>
                  </div>
                )}
              </section>
            </div>
            <div className="hod-split-side">
              <section className="panel policy-summary" aria-labelledby="policy-title">
                <div className="panel-head compact">
                  <div>
                    <h2 id="policy-title">Assignment policy</h2>
                  </div>
                </div>
                <div className="policy-callout" role="note">
                  <strong>Assignment policy is not open for this account</strong>
                  <p>IT has to enable it. Reassign studies from the list.</p>
                </div>
              </section>
              <section className="panel roster-panel">
                <div className="panel-head compact">
                  <div>
                    <h2>Workload per reader</h2>
                  </div>
                </div>
                <ul className="workload-list">
                  {roster.map((person) => (
                    <li key={person.staffId}>
                      <div className="workload-row">
                        <strong>{person.name}</strong>
                        <span>
                          {person.openCases} active,{" "}
                          <em className={person.status === "Active" ? "on" : ""}>{person.status}</em>
                        </span>
                      </div>
                      <div
                        className="bar"
                        role="img"
                        aria-label={`${person.openCases} open of ${maxLoad} on the scale`}
                      >
                        <i style={{ width: `${Math.round((person.openCases / maxLoad) * 100)}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="panel acceptance-panel">
                <div className="panel-head compact">
                  <div>
                    <h2>Recorded feedback</h2>
                  </div>
                </div>
                <strong className="data-figure">
                  {overview.metrics.feedback_count}
                </strong>
                <p className="muted-line">
                  Mean utility rating: {overview.metrics.mean_clinical_utility?.toFixed(1) ?? "Not recorded"}
                </p>
              </section>
            </div>
          </div>
        </>
      )}
      {overview && confirmCase && (
        <div className="modal-wrap">
          <div
            className="modal reassign-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reassign-title"
            aria-describedby="reassign-summary"
            ref={confirmRef}
            onKeyDown={(event) => {
              if (event.key === "Escape" && !busyKey) {
                setConfirmCase(null);
                setConfirmError("");
              }
            }}
          >
            <h2 id="reassign-title">Reassign study</h2>
            <p id="reassign-summary" className="sr-only">
              Study {confirmCase.id}, responsible doctor {confirmCase.assignee}
              {nextDoctor ? `, new doctor ${nextDoctor}` : ", choose a new doctor"}.
            </p>
            <dl className="reassign-facts">
              <div>
                <dt>Study</dt>
                <dd className="data-figure">{confirmCase.id}</dd>
              </div>
              <div>
                <dt>Responsible doctor</dt>
                <dd>{confirmCase.assignee}</dd>
              </div>
              <div>
                <dt>
                  <label htmlFor="reassign-doctor">New doctor</label>
                </dt>
                <dd>
                  <select
                    id="reassign-doctor"
                    value={nextDoctor}
                    disabled={Boolean(busyKey)}
                    onChange={(event) => setNextDoctor(event.target.value)}
                  >
                    <option value="">Select reader</option>
                    {onShift
                      .filter((person) => person.name !== confirmCase.assignee)
                      .map((person) => (
                        <option key={person.staffId} value={person.name}>
                          {person.name}
                        </option>
                      ))}
                  </select>
                </dd>
              </div>
            </dl>
            {confirmError && (
              <p className="auth-error" role="alert">
                Could not reassign this study. {confirmError}
              </p>
            )}
            <div className="policy-actions">
              <button
                type="button"
                className="secondary-button"
                disabled={Boolean(busyKey)}
                onClick={() => {
                  setConfirmCase(null);
                  setConfirmError("");
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-button"
                disabled={Boolean(busyKey) || !nextDoctor}
                onClick={() => void confirmReassign()}
              >
                {busyKey === confirmCase.id ? "Reassigning…" : "Reassign"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AssignmentEscalationView({
  page,
  policy,
  onPolicyChange,
  notify,
  service,
}: {
  page: SubPage;
  policy: AssignmentPolicy;
  onPolicyChange: (value: AssignmentPolicy) => void;
  notify: NotifyFn;
  service: { tone: string; label: string; detail: string };
}) {
  const [draft, setDraft] = useState<AssignmentPolicy>(policy);
  const { busyKey, run: runBusy } = useBusyAction(notify);
  const dirty =
    draft.mode !== policy.mode ||
    draft.escalateAfter !== policy.escalateAfter ||
    draft.notify !== policy.notify;

  return (
    <>
      <StationBar title={page.title} context={page.description} service={service} />
      <div className="policy-layout">
        <section className="panel policy-form" aria-labelledby="policy-form-title">
          <h2 id="policy-form-title">Default policy</h2>
          <fieldset>
            <legend>Assignment</legend>
            {(["workload", "round_robin"] as const).map((mode) => (
              <label key={mode} className="radio-row">
                <input
                  type="radio"
                  name="assignment-mode"
                  checked={draft.mode === mode}
                  onChange={() => setDraft({ ...draft, mode })}
                />
                <span>
                  <strong>{assignmentModeLabel[mode]}</strong>
                  <small>
                    {mode === "workload"
                      ? "Next study goes to the on-shift reader with the fewest open cases."
                      : "Studies rotate across on-shift readers in a fixed order."}
                  </small>
                </span>
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Escalation</legend>
            <label className="form-label">
              Escalate after
              <select
                value={draft.escalateAfter}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    escalateAfter: Number(event.target.value) as AssignmentPolicy["escalateAfter"],
                  })
                }
              >
                {[5, 10, 15, 20].map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes} min unread
                  </option>
                ))}
              </select>
            </label>
            <label className="form-label">
              Notify
              <select
                value={draft.notify}
                onChange={(event) =>
                  setDraft({ ...draft, notify: event.target.value as AssignmentPolicy["notify"] })
                }
              >
                {(Object.keys(notifyLabel) as AssignmentPolicy["notify"][]).map((key) => (
                  <option key={key} value={key}>
                    {notifyLabel[key]}
                  </option>
                ))}
              </select>
            </label>
          </fieldset>
          <p className="muted-line">Analysis SLA is fixed at 180 s and cannot be changed here.</p>
          <div className="policy-actions">
            <button
              type="button"
              className="secondary-button"
              disabled={!dirty}
              onClick={() => setDraft(policy)}
            >
              Discard changes
            </button>
            <button
              type="button"
              className="primary-button"
              disabled={!dirty || busyKey === "policy"}
              onClick={() => {
                const previous = policy;
                const next = draft;
                runBusy(
                  "policy",
                  "Assignment policy saved · applies to new studies",
                  () => onPolicyChange(next),
                  () => {
                    onPolicyChange(previous);
                    setDraft(previous);
                    notify("Policy change undone");
                  },
                );
              }}
            >
              {busyKey === "policy" ? "Saving…" : "Save policy"}
            </button>
          </div>
          <CtaHint show={!dirty}>Change a setting to enable Save.</CtaHint>
        </section>
        <section className="panel policy-rules" aria-labelledby="policy-rules-title">
          <div className="panel-head compact">
            <div>
              <span className="section-kicker">Read-only</span>
              <h2 id="policy-rules-title">Rules by study type</h2>
            </div>
          </div>
          <div className="case-table worklist-scroll">
            <table className="worklist-table">
              <thead>
                <tr>
                  {page.columns.map((column) => (
                    <th scope="col" key={column}>
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.rows.map((row) => (
                  <tr key={row.join("|")}>
                    {row.map((cell, index) => (
                      <td key={index}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}

type OperationsDashboard = {
  health: Record<string, string>;
  study_count: number;
  inference_tasks: Record<string, number>;
  storage: { object_count: number; bytes_used: number };
  quarantine_count: number;
  quarantine: { study_id: string; reason: string; created_at: string }[];
  events: { ts: string; event: string; actor: string; resource: string; result: string }[];
  inference_control_available: boolean;
};

type RegistryModel = {
  name?: string;
  version?: string;
  deployment_status?: string;
};

const INFERENCE_LANES = [
  { label: "Queued", statuses: ["queued", "pending"] },
  { label: "Running", statuses: ["running", "processing", "in_progress"] },
  { label: "Completed", statuses: ["completed", "succeeded", "success", "done"] },
  { label: "Failed", statuses: ["failed", "error"] },
] as const;

function formatBytes(bytes: number) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const unit = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** unit).toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

function taskCount(tasks: Record<string, number>, ...statuses: string[]) {
  return statuses.reduce((total, status) => total + (tasks[status] ?? 0), 0);
}

function inferenceLanes(tasks: Record<string, number>) {
  const used = new Set<string>(INFERENCE_LANES.flatMap((lane) => [...lane.statuses]));
  const lanes: Array<{ label: string; count: number }> = INFERENCE_LANES.map((lane) => ({
    label: lane.label,
    count: taskCount(tasks, ...lane.statuses),
  }));
  for (const [status, count] of Object.entries(tasks)) {
    if (used.has(status) || !count) continue;
    const words = status.replace(/_/g, " ");
    lanes.push({ label: words.charAt(0).toUpperCase() + words.slice(1), count });
  }
  return lanes;
}

function labelize(value: string) {
  const text = value.replace(/_/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

async function loadOperations() {
  const [dashboard, registry, directoryCount] = await Promise.all([
    fetchOperationsDashboard<OperationsDashboard>(),
    listModels<RegistryModel>().then(
      (models) => ({ models, error: "" }),
      (cause: unknown) => ({
        models: null,
        error: cause instanceof Error ? cause.message : "Could not load the model registry.",
      }),
    ),
    listDirectoryUsers<{ is_active?: boolean }>().then(
      (users) => users.filter((user) => user.is_active !== false).length,
      () => null,
    ),
  ]);
  return { dashboard, registry, directoryCount };
}

function emptyOperations({ dashboard }: Awaited<ReturnType<typeof loadOperations>>) {
  return dashboard.study_count === 0 && dashboard.quarantine_count === 0 &&
    dashboard.quarantine.length === 0 && dashboard.storage.object_count === 0 &&
    dashboard.storage.bytes_used === 0 && Object.values(dashboard.inference_tasks).every((count) => count === 0);
}

function ItView({
  onLogout,
  onOpen,
}: {
  onLogout: () => void;
  onOpen: (index: number) => void;
}) {
  const { state, reload } = useDashboardData(loadOperations, emptyOperations);
  const result = "data" in state ? state.data : null;
  const dashboard = result?.dashboard;
  const lanes = dashboard ? inferenceLanes(dashboard.inference_tasks) : [];
  const totalTasks = lanes.reduce((total, lane) => total + lane.count, 0);
  const healthEntries = Object.entries(dashboard?.health ?? {}).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string",
  );
  const liveModel = result?.registry.models?.find((model) => model.deployment_status?.toUpperCase() === "DEPLOYED");

  return (
    <div className="role-dashboard" data-state={state.status}>
      <StationBar
        title="Operations dashboard"
        context="Inference queue, stored objects, quarantine, and the model in service."
        onBackToLogin={onLogout}
      >
        <button type="button" className="secondary-button" disabled={state.status === "loading"} onClick={reload}>
          <Icon name="refresh" size={16} /> {state.status === "loading" ? "Loading…" : "Refresh"}
        </button>
      </StationBar>
      <DashboardNotice state={state} name="operations data" emptyMessage="No studies, inference tasks, stored objects, or quarantine entries are recorded." onRetry={reload} />
      {result && dashboard && (
        <>
          <section className="health-strip ops-health" aria-label="API health">
            {healthEntries.map(([name, status]) => (
              <div key={name}>
                <span className={status === "healthy" ? "healthy" : "error"}><i /></span>
                <p>
                  <strong>{name === "api" ? "API" : name === "database" ? "Database" : labelize(name)}</strong>
                  <small>{labelize(status)}</small>
                </p>
              </div>
            ))}
          </section>
          <section className="panel incidents-panel dashboard-priority" aria-labelledby="quarantine-title">
            <div className="panel-head compact">
              <div><h2 id="quarantine-title">Open quarantine</h2>
               {dashboard.quarantine_count > 0 && <p className="dashboard-attention">{dashboard.quarantine_count} awaiting review</p>}</div>
              <button type="button" className="secondary-button small" onClick={() => onOpen(1)}>
                View quarantine
              </button>
            </div>
            <div className="incident-list">
              {dashboard.quarantine_count > 0 && dashboard.quarantine.length === 0 && <p className="ops-clear">Open quarantine to see the affected studies.</p>}
              {dashboard.quarantine.map((item) => (
                <div key={`${item.study_id}-${item.created_at}`}>
                  <span className="incident-icon"><Icon name="alert" size={15} /></span>
                  <p><strong>{item.reason}</strong><small className="data-figure">{item.study_id} · {displayDateCell(item.created_at)}</small></p>
                </div>
              ))}
              {dashboard.quarantine_count === 0 && dashboard.quarantine.length === 0 && <p className="ops-clear">No study is held in quarantine.</p>}
            </div>
          </section>
          <DashboardMetrics figures={[
            ["Studies", dashboard.study_count],
            ["Inference tasks", totalTasks],
          ]} />
          <div className="ops-grid">
            <section className="panel pipeline-panel" aria-labelledby="inference-board-title">
              <div className="panel-head compact">
                <div><h2 id="inference-board-title">Inference tasks</h2></div>
              </div>
              <div className="ops-board">
                {lanes.map((lane) => (
                  <div className={`pipeline-node${lane.label === "Failed" && lane.count > 0 ? " dashboard-attention" : ""}`} key={lane.label}>
                    <strong className="ops-count">{lane.count}</strong>
                    <small className="ops-lane">{lane.label}</small>
                  </div>
                ))}
              </div>
            </section>
            <section className="panel resource-panel" aria-labelledby="storage-title">
              <div className="panel-head compact">
                <div><h2 id="storage-title">Stored objects</h2></div>
              </div>
              <div className="ops-facts">
                <div>
                  <span>Objects</span>
                  <strong>{dashboard.storage.object_count}</strong>
                </div>
                <div>
                  <span>Stored bytes</span>
                  <strong>{formatBytes(dashboard.storage.bytes_used)}</strong>
                </div>
                <button type="button" onClick={() => onOpen(5)} title={result.registry.error || undefined}>
                  <span>Live model</span>
                  <strong>{result.registry.error ? "Unavailable" : liveModel ? [liveModel.name, liveModel.version].filter(Boolean).join(" ") || "Unnamed version" : "None deployed"}</strong>
                </button>
                <div>
                  <span>Deployment</span>
                  <strong>{result.registry.error ? "Unavailable" : liveModel ? "Deployed" : "Not deployed"}</strong>
                </div>
                {result.directoryCount !== null && (
                  <button type="button" onClick={() => onOpen(4)}>
                    <span>Active accounts</span>
                    <strong>{result.directoryCount}</strong>
                  </button>
                )}
              </div>
            </section>
            <section className="panel audit-panel" aria-labelledby="audit-title">
              <div className="panel-head compact">
                <div><h2 id="audit-title">Recent audit events</h2></div>
                <button type="button" className="secondary-button small" onClick={() => onOpen(2)}>
                  Open audit log
                </button>
              </div>
              <div className="audit-table">
                {dashboard.events.map((event, index) => (
                  <div key={`${event.ts}-${event.event}-${index}`}>
                    <span className="clinical-timestamp">{displayDateCell(event.ts)}</span>
                    <strong>{event.event}</strong>
                    <span>{event.actor} · {event.resource}</span>
                    <em className={event.result === "OK" ? "" : "error"}>{event.result}</em>
                  </div>
                ))}
                {dashboard.events.length === 0 && <p className="ops-clear">No audit events are recorded.</p>}
              </div>
            </section>
          </div>
        </>
      )}
      <div className="info-strip neutral">
        <Icon name="shield" size={16} />
        <span><strong>Separation of duties:</strong> This view displays operational identifiers and audit records, not diagnostic images or masks.</span>
      </div>
    </div>
  );
}

function AuthViews({
  screen,
  onScreenChange,
  onLogin,
}: {
  screen: AuthScreen;
  onScreenChange: (screen: AuthScreen) => void;
  onLogin: (role: Role) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [hrmNotice, setHrmNotice] = useState("");
  const [gate, setGate] = useState<GateState>(screen === "expired" ? "expired" : screen === "no-role" ? "no-access" : "sign-in");
  const [slow, setSlow] = useState(false);
  const [supportReference] = useState(() => `${Math.random().toString(16).slice(2, 6)}-${Math.random().toString(16).slice(2, 6)}`.toUpperCase());
  const pendingCredentials = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (screen === "expired") setGate("expired");
    if (screen === "no-role") setGate("no-access");
  }, [screen]);

  useEffect(() => {
    if (gate === "sign-in") return undefined;
    headingRef.current?.focus({ preventScroll: true });
    if (gate !== "redirecting") return undefined;
    const timer = window.setTimeout(() => setSlow(true), 10000);
    return () => window.clearTimeout(timer);
  }, [gate]);

  const startSso = () => {
    if (pendingCredentials.current) return;
    if (!SSO_START_URL) {
      setHrmNotice("HRM sign-in is unavailable here. Use your user name and password below.");
      return;
    }
    setHrmNotice("");
    setError("");
    setSlow(false);
    setGate("redirecting");
    try {
      window.location.assign(SSO_START_URL);
    } catch {
      setGate("sign-in");
      setHrmNotice("Couldn’t open HRM sign-in. Try again or use your user name and password below.");
    }
  };

  const backToSignIn = () => {
    setError("");
    setGate("sign-in");
    onScreenChange("login");
    window.requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
  };

  const submitCredentials = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pendingCredentials.current) return;
    const fields = new FormData(event.currentTarget);
    const account = String(fields.get("username") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    if (!account || !password) {
      setError(!account ? "Enter your user name." : "Enter your password.");
      return;
    }
    setError("");
    setHrmNotice("");
    pendingCredentials.current = true;
    setSubmitting(true);
    try {
      const result = await loginApi(account, password);
      if (!Object.prototype.hasOwnProperty.call(roles, result.role)) {
        logoutApi();
        setGate("no-access");
        return;
      }
      onLogin(result.role);
    } catch (cause) {
      setError(signInFailureMessage(cause));
    } finally {
      pendingCredentials.current = false;
      setSubmitting(false);
    }
  };

  const credentialsForm = (
    <form className="login-credentials" id="login-credentials" onSubmit={submitCredentials}>
      <label>
        User name
        <input type="text" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} dir="auto" required readOnly={submitting} />
      </label>
      <label>
        Password
        <input type="password" name="password" autoComplete="current-password" required readOnly={submitting} />
      </label>
      {error && <p className="login-error" role="alert">{error}</p>}
      <button type="submit" className="login-primary" aria-disabled={submitting}>
        {submitting ? "Signing in…" : "Sign in"} <Icon name="arrow" size={16} />
      </button>
      <span className="sr-only" role="status">{submitting ? "Verifying your account and role." : ""}</span>
    </form>
  );

  const card = (() => {
    switch (gate) {
      case "redirecting":
        return (
          <>
            <div className="login-spinner" aria-hidden="true" />
            <h2 id="signin-title" ref={headingRef} tabIndex={-1}>Opening HRM sign-in</h2>
            <p className="login-card-description">
              Continue on your hospital’s sign-in page.
            </p>
            {slow && (
              <>
                <p className="login-card-description" role="status">Taking longer than expected?</p>
                <button type="button" className="login-secondary" onClick={backToSignIn}>
                  Back to sign in
                </button>
              </>
            )}
          </>
        );
      case "no-access":
        return (
          <>
            <h2 id="signin-title" ref={headingRef} tabIndex={-1}>No access</h2>
            <p className="login-card-description">Your account can’t open UDA-StrokeSeg. Contact the IT service desk and quote this reference.</p>
            <div className="login-reference" role="note">REF {supportReference}</div>
            <button type="button" className="login-primary" onClick={backToSignIn}>
              Back to sign in
            </button>
          </>
        );
      case "expired":
        return (
          <>
            <h2 id="signin-title" ref={headingRef} tabIndex={-1}>You were signed out</h2>
            <p className="login-card-description">Your session expired after being locked for inactivity. Saved mask revisions are kept.</p>
            <button type="button" className="login-primary" onClick={backToSignIn}>
              Sign in again
            </button>
          </>
        );
      default:
        return (
          <>
            <h2 id="signin-title" ref={headingRef} tabIndex={-1}>Workspace sign-in</h2>
            <p className="login-card-description">
              Use the staff account issued by your hospital.
            </p>
            <button type="button" className="login-secondary" onClick={startSso} disabled={submitting}>
              <Icon name="shield" size={16} /> Sign in with HRM
            </button>
            <div className="login-hrm-status" role="status">{hrmNotice}</div>
            <div className="login-divider">or</div>
            {credentialsForm}
            {HOSPITAL_PASSWORD_RESET_URL ? (
              <a className="login-recovery-link" href={HOSPITAL_PASSWORD_RESET_URL}>Forgot password?</a>
            ) : (
              <details className="login-recovery">
                <summary className="login-recovery-link">Forgot password?</summary>
                <p>Reset your password through your hospital’s account portal or contact your hospital IT service desk.</p>
              </details>
            )}
          </>
        );
    }
  })();

  return <LandingPage>{card}</LandingPage>;
}

function SessionLockOverlay({
  role,
  profile,
  deadline,
  onUnlock,
  onExpire,
}: {
  role: Role;
  profile: SessionProfile | null;
  deadline: number | null;
  onUnlock: () => boolean;
  onExpire: () => void;
}) {
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState(LOCK_GRACE_MS);
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(true, ref);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!deadline) return;
      const left = Math.max(0, deadline - Date.now());
      setRemaining(left);
      if (left <= 0) onExpire();
    }, 250);
    return () => window.clearInterval(timer);
  }, [deadline, onExpire]);

  return (
    <div className="session-lock" role="dialog" aria-modal="true" aria-labelledby="lock-title">
      <div className="session-lock-card" ref={ref}>
        <span className="modal-icon">
          <Icon name="lock" />
        </span>
        <h2 id="lock-title">Session locked</h2>
        <p>
          Locked after 15 minutes without activity. Sign in again to continue as {displayName(role, profile)}.
        </p>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        <button
          className="primary-button full"
          onClick={() => {
            if (!onUnlock()) setError("Sign-in is unavailable right now. Contact your administrator.");
          }}
        >
          {SSO_START_URL ? "Continue with hospital SSO" : "Sign in"}
        </button>
        <small>
          Session ends in {String(Math.floor(remaining / 60000)).padStart(2, "0")}:
          {String(Math.floor((remaining % 60000) / 1000)).padStart(2, "0")}
        </small>
      </div>
    </div>
  );
}

function AccountSettingsView({
  role,
  profile,
  profileError,
  onLogout,
}: {
  role: Role;
  profile: SessionProfile | null;
  profileError: string;
  onLogout: () => void;
}) {
  return (
    <>
      <PageIntro
        eyebrow="Account"
        title="Account settings"
        description="Identity, role, and session options."
      >
        <button className="secondary-button" onClick={onLogout}>
          <Icon name="logout" size={15} /> Sign out
        </button>
      </PageIntro>
      <section className="panel account-panel compact">
        <div className="account-identity">
          <span className="avatar">{profileInitials(role, profile)}</span>
          <div>
            <strong>{displayName(role, profile)}</strong>
            <p>
              {roles[role].label} · {staffId(profile)}
            </p>
          </div>
          <span className="chip neutral">Hospital directory profile</span>
        </div>
        {profileError && <p className="muted-line" role="alert">{profileError}</p>}
        <dl className="account-grid dense">
          <div>
            <dt>Email</dt>
            <dd>{profile?.email || "Not provided by the API"}</dd>
          </div>
          <div>
            <dt>Last login</dt>
            <dd>Not provided by the API</dd>
          </div>
          <div>
            <dt>Idle lock</dt>
            <dd>15 min</dd>
          </div>
          <div>
            <dt>Department</dt>
            <dd>{profile?.department || "Not listed"}</dd>
          </div>
        </dl>
        <p className="muted-line">Notification preferences are not exposed by the connected API.</p>
      </section>
    </>
  );
}

export default App;
