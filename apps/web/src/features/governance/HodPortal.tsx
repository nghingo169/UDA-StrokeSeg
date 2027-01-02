import { ErrorState } from "../shared/ClinicalFeedback";
import { AppShell } from "../shared/AppShell";
import { listEscalations } from "./governanceApi";
import { lazy, Suspense, useEffect, useState, useMemo, useRef, useCallback, type ReactNode } from "react";
import { useDashboardData } from "../../hooks/useDashboardData";
import { useWorkspaceMotion } from "../../hooks/useWorkspaceMotion";
import { useStudies } from "../../hooks/useStudies";
import {
  fetchOversight,
  initialPage,
  savePage,
  listConsultation,
  JoinUnconfirmed,
  joinConsultation,
  prepareRoom,
  enterConsultationLobby,
} from "../../services/workspaceApi";
import type { SessionProfile } from "../../types/account.types";
import {
  sameClinician,
  type Consultationession as Session,
  type LiveKitJoinPayload,
} from "../../types/consultation.types";
import { Icon, type NotifyFn } from "../shared/WorkspacePrimitives";

import { type Route, type Overview, type Study, pages, duration, initials, signed } from "./department";
import { OverviewScreen } from "./OverviewScreen";
import "./hod.css";

import { ConsultationDesk } from "../consultation/ConsultationDesk";
import { VirtualReviewRoom } from "../consultation/VirtualReviewRoom";
const Cases = lazy(() => import("./Cases").then((module) => ({ default: module.Cases })));
const Doctors = lazy(() => import("./Doctors").then((module) => ({ default: module.Doctors })));
const Policy = lazy(() => import("./Policy").then((module) => ({ default: module.Policy })));
const Schedule = lazy(() => import("./Schedule").then((module) => ({ default: module.Schedule })));

const loadRooms = () => listConsultation<Session>();
const hasNone = (rows: Session[]) => !rows.length;
const empty = (o: Overview) => !o.cases.length && !o.roster.length;
const icons = ["grid", "activity", "file", "people", "sliders", "chat", "calendar"] as const;

export function HodPortal({
  profile,
  notify,
  onLogout,
  settings,
}: {
  profile: SessionProfile | null;
  notify: NotifyFn;
  onLogout: () => void;
  settings: ReactNode;
}) {
  const [route, setRoute] = useState<Route>(() => ({page: initialPage(pages)}));
  const [range, setRange] = useState("all");
  const [room, setRoom] = useState<{ id: string; media?: LiveKitJoinPayload | null }>();
  const [busy, setBusy] = useState(false);
  const { page, tab } = route;
  const mainRef = useRef<HTMLElement>(null);
  useWorkspaceMotion(mainRef, page + tab, ".rad-page-head");
  const period = page === "Dashboard" ? range : "all";
  const load = useCallback(() => fetchOversight<Overview>({ time_range: period }), [period]);
  const overview = useDashboardData(load, empty);
  const sessions = useDashboardData(loadRooms, hasNone);
  const needsStudyRecords = page === "Department cases" || page === "Consultation";
  const active = useStudies(false, needsStudyRecords),
    history = useStudies(true, needsStudyRecords);
  const data = "data" in overview.state ? overview.state.data : undefined;
  const all = "data" in sessions.state ? sessions.state.data : [];
  const rooms = useMemo(() => all
    .filter(
      (s) =>
        profile && !s.invitation_status &&
        s.members.some((m) =>
          sameClinician({ id: profile.id, username: profile.username, employeeId: profile.employee_id }, m),
        ) &&
        !["FINALIZED", "COMPLETED", "CANCELLED", "ENDED_WITHOUT_CONSENSUS"].includes(s.status),
    )
    .sort(
      (a, b) =>
        Number(b.status === "LIVE") - Number(a.status === "LIVE") ||
        String(a.scheduled_at).localeCompare(String(b.scheduled_at)),
    ), [all, profile]);
  const studies = useMemo(() => new Map([...active.studies, ...history.studies].map((s) => [s.id, s])),
    [active.studies, history.studies]);
  const studyRows = useMemo(() => [...studies.values()], [studies]);
  const [late, setLate] = useState<string[]>([]);
  const [alertError, setAlertError] = useState(false);
  useEffect(() => {
    let stopped = false;
    let timer: number;
    async function poll() {
      try {
        const ids = await listEscalations();
        if (!stopped) {
          setLate(ids);
          setAlertError(false);
        }
      } catch {
        if (!stopped) setAlertError(true);
      }
      if (!stopped) timer = window.setTimeout(poll, 30000);
    }
    void poll();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, []);
  const { cases, overdue } = useMemo(() => {
    const merged = new Map<string, Study>();
    for (const item of data?.cases || []) merged.set(item.id, { ...studies.get(item.id), ...item });
    for (const s of studies.values()) if (!merged.has(s.id)) merged.set(s.id, s);
    for (const id of late) {
      const row = merged.get(id);
      if (row && !signed(row)) merged.set(id, { ...row, progress: "overdue" });
    }
    const cases = [...merged.values()];
    const overdue = (data?.cases || [])
      .map((item) => merged.get(item.id) || item)
      .filter((s) => s.progress === "overdue" && !signed(s))
      .sort((a, b) => (b.waitingMinutes ?? 0) - (a.waitingMinutes ?? 0));
    return { cases, overdue };
  }, [studies, data, late]);
  const name = profile?.display_name || "Head of department";
  const go = (next: Route) => {
    setRoute(next);
    savePage(next.page);
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  };
  const reviewEscalations = () => {
    overview.reload();
    active.reload();
    history.reload();
    go({ page: "Department cases", id: late[0], filter: "Overdue" });
  };
  const openStudy = (id: string) => go({ page: "Department cases", id });
  const join = async (s: Session) => {
    if (busy) return;
    setBusy(true);
    try {
      if (s.status === "LIVE") {
        const member = profile && s.members.find(m =>
          sameClinician({ id: profile.id, username: profile.username, employeeId: profile.employee_id }, m));
        const result = await joinConsultation(s.id, undefined, member?.user_id);
        if (!result || result.waiting) throw Error();
        prepareRoom(s.id, result.session as Session);
        setRoom({ id: s.id, media: result.livekit });
      } else {
        const lobby = s.status !== "AWAITING_CONCLUSION" ? await enterConsultationLobby(s.id) : undefined;
        prepareRoom(s.id, lobby);
        setRoom({ id: s.id });
      }
    } catch (cause) {
      notify(cause instanceof JoinUnconfirmed ? cause.message : "Could not enter consultation. Check your invitation and try again.");
    } finally {
      setBusy(false);
    }
  };
  if (room)
    return (
      <Suspense fallback={<p role="status">Joining consultation…</p>}>
        <div className="radiologist-portal reading-mode dark-glass">
          <VirtualReviewRoom profile={profile}
            sessionId={room.id}
            initialMedia={room.media}
            role="hod"
            notify={notify}
            onBack={() => {
              setRoom(undefined);
              sessions.reload();
            }}
          />
        </div>
      </Suspense>
    );
  const counts = [
    undefined,
    undefined,
    data?.metrics.active_cases,
    data?.roster.length,
    undefined,
    all.length,
  ];
  const props = { name, route, go, cases, rooms, join, reload: overview.reload, notify };
  return (
    <AppShell role="Head of department" className="hd" name={name} initials={initials(name)} logout={onLogout} settings={()=>go({page:"Settings"})}
 items={pages.map((label,i)=>({label,icon:<Icon name={icons[i]}/>,count:counts[i],active:label===page,open:()=>go({page:label})}))} help={()=>notify("Contact your hospital IT service desk for help.")} context={<>{alertError && <p role="status">Escalation updates unavailable.</p>}
          {!!late.length && (
            <button
              aria-live="polite"
              onClick={reviewEscalations}
            >
              {late.length} escalated · Review
            </button>
          )}
          {!!overdue.length && (
            <div className="rad-shift">
              <strong>{overdue.length} overdue cases</strong>
              <p>Longest wait {duration(overdue[0])}</p>
              <button
                className="rad-primary"
                onClick={() => go({ page: "Department cases", filter: "Overdue" })}
              >
                Review
              </button>
            </div>
          )}
          </>}> 
      <main className="rad-main" tabIndex={-1} ref={mainRef} id="main-content" aria-busy={busy}>
        {page === "Settings" ? (
          <>
            {settings}
            
          </>
        ) : page === "Consultation" ? (
          <Suspense fallback={<p role="status">Loading consultations…</p>}>
            <ConsultationDesk
              role="hod"
              profile={profile}
              sessions={all}
              loading={sessions.state.status === "loading"}
              error={sessions.state.status === "error" ? sessions.state.message : ""}
              retry={sessions.reload}
              studies={studyRows}
              studiesLoading={active.loading || history.loading}
              studiesError={!!(active.error || history.error)}
              retryStudies={() => {
                active.reload();
                history.reload();
              }}
              openStudy={openStudy}
              openRoom={(id, media) => setRoom({ id, media })}
              created={sessions.reload}
              updated={sessions.reload}
              notify={notify}
            />
          </Suspense>
        ) : (
          <div className="hd-layout" key={JSON.stringify(route)}>
            {page === "Home" && sessions.state.status === "error" && overview.state.status === "error" ? (
              <ErrorState
                message="Department data and consultations are unavailable."
                retry={() => {
                  overview.reload();
                  sessions.reload();
                }}
              />
            ) : page === "My schedule" ? (
              sessions.state.status === "error" ? (
                <div className="hd-center">
                  <header className="rad-page-head" data-ui-region="header">
                    <h1>My schedule</h1>
                  </header>
                  <ErrorState message="Consultations unavailable." retry={sessions.reload} />
                </div>
              ) : (
                <Suspense fallback={<p role="status">Loading schedule…</p>}>
                  <Schedule {...props} loading={sessions.state.status === "loading"} />
                </Suspense>
              )
            ) : !data ? (
              overview.state.status === "error" ? (
                <ErrorState message={overview.state.message} retry={overview.reload}/>
              ) : (
                <p role="status">Loading department…</p>
              )
            ) : page === "Doctors" ? (
              <Suspense fallback={<p role="status">Loading doctors…</p>}>
                <Doctors {...props} data={data} />
              </Suspense>
            ) : page === "Department cases" ? (
              <Suspense fallback={<p role="status">Loading department cases…</p>}>
                <Cases {...props} data={data} incomplete={!!(active.error || history.error)} />
              </Suspense>
            ) : page === "Assignment policy" ? (
              <Suspense fallback={<p role="status">Loading assignment policy…</p>}>
                <Policy data={data} reload={overview.reload} notify={notify} />
              </Suspense>
            ) : (
              <OverviewScreen
                {...props}
                data={data}
                overdue={overdue}
                consultationStatus={sessions.state.status}
                retryConsultations={sessions.reload}
                range={range}
                setRange={setRange}
              />
            )}
          </div>
        )}
      </main>
    </AppShell>
  );
}
