import { ClinicalNoteText } from "@/features/radiologist/NoteLayout";
import { LoadingScreen } from "./features/shared/LoadingScreen";
import "./session-lock.css";
import {
  Icon, PageIntro, PagePager, PriorityBadge,
  StationBar, displayCell, displayDateCell, formatOnset, serviceReadout, type NotifyFn,
} from "./features/shared/WorkspacePrimitives";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type FormEvent,
} from "react";
import {
  fetchCurrentUser,
  loginApi,
  resumeWorkspace,
  listConsultation,
  listModels,
  listNotifications,
  logoutApi,
  preloadWorkspace,
  subscribeToSessionRejection,
  type WorkspaceNotification,
} from "./services/workspaceApi";
import type { SessionProfile } from "./types/account.types";
import type { ClinicalRole, Consultationession, LiveKitJoinPayload } from "./types/consultation.types";
import LandingPage from "./features/landing/LandingPage";
import type { CaseStatus, StrokeCase } from "./types/strokeCase";
import { mapLiveStudy, useStudies } from "./hooks/useStudies";
import { useDashboardData, type DashboardData } from "./hooks/useDashboardData";
import { useFocusTrap } from "./hooks/useFocusTrap";
import { useSessionTimeout } from "./hooks/useSessionTimeout";
import { useWorkspaceMotion } from "./hooks/useWorkspaceMotion";
import { navByRole, roles, subPages } from "./config/workspace";
import type { Role, SubPage } from "./types/workspace";
import {
  sexInitial,
  territoryPhrase,
} from "./utils/studyPresentation";

// Keep role bundles separate, but mount the first screen as soon as its
// import resolves, without another Suspense fallback/reveal interval.
function rolePortal<P extends object>(role: Role, load: () => Promise<{ default: ComponentType<P> }>) {
  let loaded: ComponentType<P> | undefined;
  return function Portal(props: P) {
    const [View, setView] = useState(() => loaded);
    const [failure, setFailure] = useState<Error>();
    useEffect(() => {
      if (View) return;
      let active = true;
      void load().then(({ default: component }) => {
        loaded = component;
        if (active) setView(() => component);
      }, error => {
        if (active) setFailure(error instanceof Error ? error : new Error("Workspace unavailable"));
      });
      return () => { active = false; };
    }, [View]);
    if (failure) throw failure;
    return View ? <View {...props} /> : <PortalLoadingScreen role={role} />;
  };
}

const loadHodPortal = () => import("./features/governance/HodPortal").then(m => ({ default: m.HodPortal }));
const loadPhysicianPortal = () => import("./features/physician/PhysicianView").then(m => ({ default: m.PhysicianView }));
const loadRadiologistPortal = () => import("./features/radiologist/RadiologistPortal").then(m => ({ default: m.RadiologistPortal }));
const loadAdminPortal = () => import("./features/admin/AdminPortal").then(m => ({ default: m.AdminPortal }));
const HodPortal = rolePortal("hod", loadHodPortal);
const LiveReviewerRosterView = lazy(() => import("./features/governance/LiveReviewerRosterView").then(m => ({ default: m.LiveReviewerRosterView })));
const PhysicianView = rolePortal("physician", loadPhysicianPortal);
const CaseWorkspace = lazy(() => import("./features/radiologist/CaseWorkspace").then(m => ({ default: m.CaseWorkspace })));
const RadiologistPortal = rolePortal("radiologist", loadRadiologistPortal);
const SignedWorklistCase = lazy(() => import("./features/radiologist/SignedWorklistCase").then(m => ({ default: m.SignedWorklistCase })));
const ConsultationDesk = lazy(() => import("./features/consultation/ConsultationDesk").then(m => ({ default: m.ConsultationDesk })));
const RadiologistScheduleView = lazy(() => import("./features/radiologist/ShiftCalendar").then(m => ({ default: m.RadiologistScheduleView })));
const AdminPortal = rolePortal("it", loadAdminPortal);

type AuthScreen = "login" | "expired" | "no-role";
type GateState = "sign-in" | "redirecting" | "no-access" | "expired";
const LOCK_GRACE_MS = 5 * 60 * 1000;
/** Where "Continue with hospital SSO" sends the browser (OIDC/SAML start endpoint). */
const SSO_START_URL = String(import.meta.env.VITE_SSO_START_URL || "").trim();
const HOSPITAL_PASSWORD_RESET_URL = String(import.meta.env.VITE_HOSPITAL_PASSWORD_RESET_URL || "").trim();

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

function PortalLoadingScreen({ role }: { role: Role }) {
  const className = role === "physician" ? "ph" : role === "hod" ? "hd" : "";
  return (
    <div className={`radiologist-portal ${className}`} aria-busy="true">
      {role === "it" ? (
        <div className="it-portal">
          <LoadingScreen message="Opening the IT workspace…" />
        </div>
      ) : (
        <LoadingScreen message={`Opening the ${roles[role].label} workspace…`} />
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
    return "Check your user name and password then try again.";
  }
  return "Sign-in failed. Try again or contact your hospital IT service desk.";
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
  const [resuming, setResuming] = useState(true);
  const resume = useRef<ReturnType<typeof resumeWorkspace> | null>(null);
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
  const [emergencyKeepAlive, setEmergencyKeepAlive] = useState(false);
  const [hasUnsavedWork, setHasUnsavedWork] = useState(false);

  const pushToast = useCallback<NotifyFn>((message, undo) => setToast({ message, undo }), []);

  const resetSession = useCallback((screen: AuthScreen) => {
    setAuthed(false);
    setSessionLocked(false);
    setLockDeadline(null);
    setShowAccount(false);
    setAuthScreen(screen);
    setHasUnsavedWork(false);
  }, []);

  useEffect(() => subscribeToSessionRejection(() => resetSession("expired")), [resetSession]);
  useEffect(() => {
    let active = true;
    resume.current ??= resumeWorkspace();
    void resume.current.then((restored) => {
      if (!active) return;
      if (restored) {
        preloadWorkspace(restored);
        setRole(restored);
        setAuthed(true);
      }
      setResuming(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!authed) {
      setProfile(null);
      setProfileError("");
      return;
    }
    if (profile) return;
    let active = true;
    setProfileError("");
    void fetchCurrentUser()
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
  }, [authed, role, profile]);

  useEffect(() => {
    const syncSchedule = () => {
      const open = schedulePathOpen();
      setScheduleOpen(open);
      if (open) {
        setActiveNav(0);
        setShowAccount(false);
      }
    };
    window.addEventListener("popstate", syncSchedule);
    return () => window.removeEventListener("popstate", syncSchedule);
  }, []);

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
        logoutApi();
        resetSession("expired");
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sessionLocked, lockDeadline, resetSession]);

  const completeLogin = (nextRole: Role, nextProfile?: SessionProfile) => {
    preloadWorkspace(nextRole, Boolean(nextProfile));
    setProfile(nextProfile ?? null);
    setProfileError("");
    setAuthed(true);
    setRole(nextRole);
    setActiveNav(0);
    setShowAccount(false);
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
    resetSession("login");
  };

  if (resuming) return <LoadingScreen message="Checking session…" />;
  if (!authed) {
    return (
      <div className="dark-glass">
        <AuthViews screen={authScreen} onScreenChange={setAuthScreen} onLogin={completeLogin} />
        <AppToast toast={toast} onDismiss={() => setToast(null)} />
      </div>
    );
  }

  return (
    <Suspense fallback={<PortalLoadingScreen role={role} />}>
      {role === "it" ? (
        <AdminPortal name={displayName(role, profile)} initials={profileInitials(role, profile)} logout={logout} notify={pushToast}
          settings={<AccountSettingsView role={role} profile={profile} profileError={profileError} onLogout={logout} />} />
      ) : role === "physician" ? (
        <PhysicianView profile={profile} notify={pushToast} onLogout={logout} onUnsavedChange={setHasUnsavedWork}
          settings={<AccountSettingsView role={role} profile={profile} profileError={profileError} onLogout={logout} />} />
      ) : role === "hod" ? (
        <HodPortal
          profile={profile}
          notify={pushToast}
          onLogout={logout}
          settings={<AccountSettingsView role={role} profile={profile} profileError={profileError} onLogout={logout} />}
        />
      ) : (
        <RadiologistPortal profile={profile} notify={pushToast} onLogout={logout} onUnsavedChange={setHasUnsavedWork} />
      )}
      {sessionLocked && <SessionLockOverlay
        role={role}
        profile={profile}
        deadline={lockDeadline}
        onUnlock={() => {
          if (SSO_START_URL) { window.location.assign(SSO_START_URL); return true; }
          logout();
          return true;
        }}
        onExpire={logout}
      />}
      <AppToast toast={toast} onDismiss={() => setToast(null)} />
    </Suspense>
  );
}

function displayName(role: Role, profile: SessionProfile | null = null) {
  return profile?.display_name || profile?.username || roles[role].label;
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
}: {
  role: Role;
  pageTitle: string;
  apiStatus: "offline" | "connecting" | "online";
  onMenu: () => void;
  onLockNow: () => void;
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

function SubWorkspaceView({
  role,
  profile,
  page,
  notify,
  onOpenConsultation,
  service,
}: {
  role: Role;
  profile: SessionProfile | null;
  page: SubPage;
  notify: NotifyFn;
  onOpenConsultation: (sessionId: string, media?: LiveKitJoinPayload | null) => void;
  service: { tone: string; label: string; detail: string };
}) {
  const [query, setQuery] = useState("");
  const [lockedReport, setLockedReport] = useState<string[] | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [remoteData, setRemoteData] = useState<{ columns: string[]; rows: string[][] } | null>(null);
  const [remoteLoading, setRemoteLoading] = useState(true);
  const [remoteError, setRemoteError] = useState("");
  const [consultations, setConsultations] = useState<Consultationession[]>([]);
  const [consultationLoading, setConsultationLoading] = useState(false);
  const [consultationError, setConsultationError] = useState("");
  const [consultationReload, setConsultationReload] = useState(0);
  const isStudyPage = page.title === "Report" || (role === "physician" && page.title === "Cases");
  const isConsultation = page.title.toLowerCase().includes("consultation");
  const canReadStudies = role === "radiologist" || role === "physician" || role === "hod";
  const {
    studies: signedStudyRecords,
    loading: signedLoading,
    error: signedError,
    reload: reloadSignedStudies,
  } = useStudies(true, (isStudyPage || isConsultation) && canReadStudies);
  const {
    studies: activeStudyRecords,
    loading: activeStudiesLoading,
    error: activeStudiesError,
    reload: reloadActiveStudies,
  } = useStudies(false, isConsultation && canReadStudies);
  const supportedEndpointPage = page.title === "Model approval";

  useEffect(() => {
    if (!isConsultation) return;
    let active = true;
    setConsultationLoading(true);
    setConsultationError("");
    void listConsultation<Consultationession>()
      .then((rows) => {
        if (active) setConsultations(Array.isArray(rows) ? rows : []);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setConsultations([]);
        setConsultationError(
          cause instanceof Error ? cause.message : "Could not load consultation sessions.",
        );
      })
      .finally(() => {
        if (active) setConsultationLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isConsultation, consultationReload]);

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
        `RPT-${record.id}${record.report_version ? ` - v${record.report_version}` : ""}`,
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
          <p>The connected API does not expose stored assignment policies.</p>
        </section>
      </>
    );
  }

  if (isConsultation) {
    const clinicalRole: ClinicalRole =
      role === "hod" ? "hod" : role === "physician" ? "physician" : "radiologist";
    return (
      <ConsultationDesk
        sessions={consultations}
        loading={consultationLoading}
        error={consultationError}
        retry={() => setConsultationReload((n) => n + 1)}
        studies={[
          ...new Map(
            [...activeStudyRecords, ...signedStudyRecords].map((study) => [study.id, study]),
          ).values(),
        ]}
        studiesLoading={activeStudiesLoading || signedLoading}
        studiesError={Boolean(activeStudiesError || signedError)}
        retryStudies={() => {
          void reloadActiveStudies();
          void reloadSignedStudies();
        }}
        profile={profile}
        role={clinicalRole}
        openStudy={(studyId) => notify(`Open study ${studyId} from Cases or Reports.`)}
        openRoom={onOpenConsultation}
        created={(session) => {
          setConsultationLoading(false);
          setConsultationError("");
          setConsultations((rows) => [session, ...rows.filter((row) => row.id !== session.id)]);
        }}
        updated={(session) => {
          setConsultations((rows) => [session, ...rows.filter((row) => row.id !== session.id)]);
        }}
        notify={notify}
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
          <Icon name="lock" size={14} /> Released {lockedReport[4]}. Corrections are issued as new versions.
        </p>
        <h3>Impression</h3>
        <ClinicalNoteText text={resolvedStudy?.clinicalNote ?? undefined} />
        <p>
          {resolvedStudy
            ? `${resolvedStudy.measurementAvailable ? `Released volume ${resolvedStudy.volume.toFixed(2)} mL.` : "No archived measurements."} Signed by ${resolvedStudy.signer}.`
            : "The physician reads this impression. It cannot be edited here."}
        </p>
        <dl className="locked-report-facts">
          <div>
            <dt>Study</dt>
            <dd className="data-figure">{lockedReport[1]}</dd>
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
            {!loading && !error && <span className="data-figure">{rows.length} records</span>}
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
                          className="table-link data-figure"
                          onClick={() => {
                            if (row[2] === "Signed") setLockedReport(row);
                          }}
                        >
                          {cell}
                        </button>
                      ) : (
                        /^(?:time|received|signed|updated|last (?:activity|backup|sync))$/i.test(columns[cellIndex] ?? "")
                          ? <span className="clinical-timestamp">{cell}</span>
                          : /^(?:study|employee id|version)$/i.test(columns[cellIndex] ?? "")
                            ? <span className="data-figure">{cell}</span>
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
  const worklistNotice = useRef<HTMLDivElement>(null);
  const previewHeading = useRef<HTMLHeadingElement>(null);
  useWorkspaceMotion(worklistNotice, scheduleOpen ? null : loading ? "loading" : error ? "error" : !selected && !filtered.length ? "empty" : null);
  useWorkspaceMotion(previewHeading, scheduleOpen || loading || error || selected ? null : preview?.id);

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
        <div className="empty-state" ref={worklistNotice} role="status">Loading worklist…</div>
      </>
    );
  }
  if (error) {
    return (
      <>
        <StationBar title="Worklist" context="The database request did not complete." service={service} onBackToLogin={onLogout} />
        <div className="empty-state" ref={worklistNotice} role="alert">
          <strong>Could not load the worklist</strong>
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={() => void reload()}>Retry</button>
        </div>
      </>
    );
  }

  if (selected) {
    if (selected.reportVersion !== undefined || selected.workflow === "Signed off") {
      return <SignedWorklistCase key={`${selected.id}:${selected.reportVersion}`} study={selected} onBack={closeStudy} />;
    }
    return (
      <CaseWorkspace
        key={selected.id}
        study={selected}
        onBack={() => {
          closeStudy();
          void reload();
        }}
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
              <div className="empty-state" ref={worklistNotice}>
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
              <h2 ref={previewHeading} className="data-figure">{preview.id}</h2>
              {!preview.seriesAvailable && <p className="sketch-muted">Missing MRI series: {preview.missingModalities.join(", ").toUpperCase()}.</p>}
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
                  <strong className={preview.nihssAvailable ? "data-figure" : undefined}>{preview.nihssAvailable ? preview.nihss : "Unavailable"}</strong>
                </div>
                <div>
                  <span>Territory</span>
                  <strong>{preview.reportVersion === undefined && preview.measurementAvailable ? territoryPhrase(preview) : "Unavailable"}</strong>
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
                  Start reviewing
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
    <p key={state.status} className="dashboard-notice" role="status">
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

function AuthViews({
  screen,
  onScreenChange,
  onLogin,
}: {
  screen: AuthScreen;
  onScreenChange: (screen: AuthScreen) => void;
  onLogin: (role: Role, profile?: SessionProfile) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [hrmNotice, setHrmNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [hasCredentials, setHasCredentials] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [gate, setGate] = useState<GateState>(screen === "expired" ? "expired" : screen === "no-role" ? "no-access" : "sign-in");
  const [slow, setSlow] = useState(false);
  const pendingCredentials = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (screen === "expired") setGate("expired");
    if (screen === "no-role") setGate("no-access");
  }, [screen]);

  useEffect(() => {
    if (gate === "sign-in") return undefined;
    headingRef.current?.focus({ preventScroll: gate !== "expired" });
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
    setHasCredentials(false);
    setShowPassword(false);
    setRecoveryOpen(false);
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
      onLogin(result.role, result.user);
    } catch (cause) {
      setError(signInFailureMessage(cause));
    } finally {
      pendingCredentials.current = false;
      setSubmitting(false);
    }
  };

  const credentialsForm = (
    <form className="login-credentials" id="login-credentials" onSubmit={submitCredentials} onChange={(event) => {
      const fields = new FormData(event.currentTarget);
      setHasCredentials(Boolean(String(fields.get("username") ?? "").trim() && fields.get("password")));
    }}>
      <label htmlFor="login-username">
        Username
        <input id="login-username" type="text" name="username" placeholder="Username" autoComplete="username" autoCapitalize="none" spellCheck={false} dir="auto" required readOnly={submitting} />
      </label>
      <div>
        <label htmlFor="login-password">Password</label>
        <div className="login-password-field">
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            name="password"
            placeholder="Password"
            autoComplete="current-password"
            data-lpignore="true"
            data-1p-ignore="true"
            required
            readOnly={submitting}
          />
          <button
            type="button"
            className="login-password-toggle"
            aria-controls="login-password"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z" />
              <circle cx="12" cy="12" r="2.7" />
              {showPassword && <path d="m3 3 18 18" />}
            </svg>
          </button>
        </div>
      </div>
      {error && <p className="login-error" role="alert">{error}</p>}
      <div className="login-actions">
        <button type="submit" className="landing-primary" disabled={!hasCredentials || submitting}>
          {submitting ? "Signing in…" : "Log in"}
        </button>
        {HOSPITAL_PASSWORD_RESET_URL ? (
          <a className="login-recovery-link" href={HOSPITAL_PASSWORD_RESET_URL}>Forgot password</a>
        ) : (
          <button type="button" className="login-recovery login-recovery-link" aria-expanded={recoveryOpen}
            aria-controls="login-recovery-help" onClick={() => setRecoveryOpen((open) => !open)}>Forgot password</button>
        )}
      </div>
      {!HOSPITAL_PASSWORD_RESET_URL && (
        <p id="login-recovery-help" className="login-card-description" hidden={!recoveryOpen}>
          Contact your hospital IT service desk to reset your password.
        </p>
      )}
      <span className="sr-only" role="status">{submitting ? "Verifying your account and role." : ""}</span>
    </form>
  );

  const card = (() => {
    switch (gate) {
      case "redirecting":
        return (
          <>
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
            <p className="login-card-description">Your account can’t open UDA-StrokeSeg. Contact the IT service desk to check your access.</p>
            <button type="button" className="login-secondary" onClick={backToSignIn}>
              Back to sign in
            </button>
          </>
        );
      case "expired":
        return (
          <>
            <h2 id="signin-title" ref={headingRef} tabIndex={-1}>You were signed out</h2>
            <p className="login-card-description">Your session ended. Sign in again to continue. Saved mask revisions are kept.</p>
            <button type="button" className="login-secondary" onClick={backToSignIn}>
              Sign in again
            </button>
          </>
        );
      default:
        return (
          <>
            <h2 id="signin-title" ref={headingRef} tabIndex={-1}>Log in to UDA-StrokeSeg</h2>
            <p className="login-card-description">
              Use the staff account issued by your hospital.
            </p>
            <button type="button" className="landing-primary login-hrm" onClick={startSso} disabled={submitting}>
              Log in with HRM
            </button>
            <div className="login-hrm-status" role="status">{hrmNotice}</div>
            <div className="login-divider">or</div>
            {credentialsForm}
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
      <div className="lock-panel" ref={ref}>
        <span className="lock-panel-icon">
          <Icon name="lock" size={26} />
        </span>
        <div>
          <h2 id="lock-title">Session locked</h2>
          <p>
            No activity for 15 minutes. Sign in again to continue as <strong>{displayName(role, profile)}</strong>.
          </p>
        </div>
        <div className="lock-panel-timer" data-ending={remaining <= 60000}>
          <span>Session ends in</span>
          <time>
            {String(Math.floor(remaining / 60000)).padStart(2, "0")}:
            {String(Math.floor((remaining % 60000) / 1000)).padStart(2, "0")}
          </time>
        </div>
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
        title="Account settings"
        description="Identity, role, and session options."
      >
        <button className="secondary-button" onClick={onLogout}>
          <Icon name="logout" size={15} /> Sign out
        </button>
      </PageIntro>
      <section className="panel account-panel compact">
        {profileError ? (
          <p className="muted-line" role="alert">{profileError}</p>
        ) : !profile ? (
          <p className="muted-line" role="status">Loading directory profile…</p>
        ) : (
          <>
            <div className="account-identity">
              <span className="avatar">{profileInitials(role, profile)}</span>
              <div>
                <strong>{displayName(role, profile)}</strong>
                <p>{roles[role].label} - <span className="data-figure">{staffId(profile)}</span></p>
              </div>
            </div>
            <dl className="account-grid dense">
              <div><dt>Email</dt><dd>{profile.email || "Not listed"}</dd></div>
              <div><dt>Department</dt><dd>{profile.department || "Not listed"}</dd></div>
            </dl>
          </>
        )}
        <dl className="account-grid dense">
          <div><dt>Idle lock</dt><dd className="data-figure">15 min</dd></div>
        </dl>
        <p className="muted-line">Notification preferences are not exposed by the connected API.</p>
      </section>
    </>
  );
}

export default App;