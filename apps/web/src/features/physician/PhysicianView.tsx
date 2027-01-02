import { ErrorState } from "../shared/ClinicalFeedback";
import { AppShell } from "../shared/AppShell";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStudies } from "@/hooks/useStudies";
import { Icon, type NotifyFn } from "../shared/WorkspacePrimitives";

import { useEntrance } from "../consultation/useEntrance";
import { initialPage, listConsultation, prepareRoom, savePage } from "@/services/workspaceApi";
import {
  pages,
  stamp,
  start,
  closed,
  member,
  type Desk,
  type Page,
  type Session,
  type Study,
  type Plan,
} from "./model";
import { Home, StudyList } from "./StudyList";
import "../radiologist/radiologist-portal.css";
import "./physician.css";

import { VirtualReviewRoom } from "../consultation/VirtualReviewRoom";
import { Consultations, RequestDialog } from "./Consultations";
const Schedule = lazy(() => import("./Schedule").then((module) => ({ default: module.Schedule })));
const SignedResult = lazy(() =>
  import("./SignedResult").then((module) => ({ default: module.SignedResult })),
);

type Props = {
  settings: React.ReactNode;
  profile: Desk["profile"];
  notify: NotifyFn;
  onLogout: () => void;
  onUnsavedChange: (dirty: boolean) => void;
};
export function PhysicianView({ profile, notify, onLogout, onUnsavedChange, settings }: Props) {
  const [page, setPage] = useState<Page | "Settings">(() => initialPage(pages));
  const showQueue = page === "Home" || page === "Patient worklist" || page === "Consultation";
  const showReports = showQueue || page === "Cases";
  const shouldLoadConsultations = page === "Home" || page === "Consultation" || page === "My schedule";
  const reports = useStudies(true, showReports),
    queue = useStudies(false, showQueue);
  const [result, setResult] = useState("");
  const [plans, setPlans] = useState<Record<string, Plan>>({});
  const [sessions, setSessions] = useState<Session[]>();
  const [sessionError, setError] = useState("");
  const [revision, reload] = useState(0);
  const [selected, select] = useState("");
  const [consultationView, resetConsultationView] = useState(0);
  const [request, setRequest] = useState<string>();
  const [room, setRoom] = useState("");
  const ref = useEntrance<HTMLElement>(room ? false : result || page, true);
  useEffect(() => {
    if (room) return;
    let active = true;
    async function load() {
      try {
        const data = await listConsultation<Session>();
        if (active) {
          setSessions(data);
          setError("");
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Consultations unavailable");
      }
    }
    if (!shouldLoadConsultations) return;
    void load();
    const timer = setInterval(() => { if (!document.hidden) void load(); }, 20000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [revision, room, shouldLoadConsultations]);
  const { signed, waiting, pending } = useMemo(() => {
    const signed: Study[] = reports.studies
      .map((s) => ({ ...s, released: true, ...(plans[s.id] ? { plan: plans[s.id] } : {}) }))
      .sort((a, b) => (Date.parse(b.signed || "") || 0) - (Date.parse(a.signed || "") || 0));
    const ids = new Set(signed.map((s) => s.id));
    const waiting = queue.studies
      .filter((s) => !ids.has(s.id))
      .map((s) => ({ ...s, released: false }));
    const pending = signed.filter((s) => !s.plan);
    return { signed, waiting, pending };
  }, [reports.studies, queue.studies, plans]);
  const openSessions = (sessions || []).filter((s) => !closed(s));
  const upcoming = openSessions
    .filter(
      (s) =>
        !s.invitation_status && member(s, profile) &&
        (s.status === "LIVE" || Date.parse(s.scheduled_end_at || start(s)) >= Date.now()),
    )
    .sort(
      (a, b) =>
        Number(b.status === "LIVE") - Number(a.status === "LIVE") ||
        Date.parse(start(a)) - Date.parse(start(b)),
    );
  const unsaved = useRef(false);
  const trackChanges = useCallback(
    (value: boolean) => {
      unsaved.current = value;
      onUnsavedChange(value);
    },
    [onUnsavedChange],
  );
  function canLeave() {
    return !unsaved.current || window.confirm("Discard unsaved assessment, plan and feedback?");
  }
  function go(next: Page | "Settings") {
    if (!canLeave()) return false;
    if (next === "Home") {
      reports.reload();
      queue.reload();
      setPlans({});
    }
    setPage(next);
    savePage(next);
    setResult("");
    window.scrollTo(0, 0);
    return true;
  }
  const desk: Desk = {
    profile,
    signed,
    waiting,
    sessions: sessions || [],
    upcoming,
    go,
    notify,
    open: (s) => {
      if (go("Cases")) setResult(s.id);
    },
    consult: (s) => {
      resetConsultationView(n => n + 1);
      select(s.id);
      go("Consultation");
    },
    create: (s) => setRequest(s?.id || ""),
    join: (s) => {
      select(s.id);
      if (s.invitation_status) { go("Consultation"); return; }
      if (page !== "Consultation") prepareRoom(s.id);
      setRoom(s.id);
    },
    refresh: () => reload((n) => n + 1),
  };
  const study = signed.find((s) => s.id === result);
  const counts = [
    null,
    reports.loading || queue.loading || reports.error || queue.error
      ? null
      : signed.length + waiting.length,
    reports.loading || reports.error ? null : signed.length,
    sessions ? openSessions.length : null,
    null,
  ];
  if (room)
    return (
      <Suspense fallback={<p role="status">Joining consultation…</p>}>
        <div className="radiologist-portal reading-mode dark-glass">
          <VirtualReviewRoom profile={profile}
            sessionId={room}
            role="physician"
            notify={notify}
            onBack={() => {
              setRoom("");
              go("Consultation");
            }}
          />
        </div>
      </Suspense>
    );
  return (
    <AppShell role="Stroke physician" className="ph" name={profile?.display_name||profile?.username} initials={profile?.initials} logout={()=>canLeave()&&onLogout()} settings={()=>go("Settings")}
 items={pages.map((label,i)=>({label,icon:<Icon name={(["grid","activity","file","chat","calendar"] as const)[i]}/>,count:counts[i],active:label===page,open:()=>go(label)}))} help={()=>notify("Contact your hospital IT service desk for help.")} context={<>{!!pending.length && (
            <div className="rad-shift">
              <strong>
                {pending.length} treatment {pending.length === 1 ? "plan" : "plans"} to record
              </strong>
              <p>Oldest signed result {stamp(pending.at(-1)?.signed)}</p>
              <button
                className="rad-primary"
                onClick={() => desk.open(pending[pending.length - 1])}
              >
                Open
              </button>
            </div>
          )}
          </>}> 
      <main
        id="main-content"
        ref={ref}
        data-ui-region={page === "My schedule" ? "content" : undefined}
      >
        {showQueue && queue.error && (
          <ErrorState message={queue.error} retry={queue.reload} label="Retry worklist"/>
        )}
        {shouldLoadConsultations && sessionError && (page !== "Consultation" || sessions) && (
          <ErrorState message={sessionError} retry={desk.refresh} label="Retry consultations"/>
        )}
        {page === "Settings" ? (
          <div className="ph-body">{settings}</div>
        ) : page !== "Consultation" && showReports && reports.error ? (
          <ErrorState message={reports.error} retry={reports.reload} label="Retry results"/>
        ) : (page !== "Consultation" && ((showReports && reports.loading) || (showQueue && queue.loading))) ||
          (shouldLoadConsultations && !sessions && !sessionError) ? (
          <p role="status">Loading {page.toLowerCase()}…</p>
        ) : study ? (
          <Suspense fallback={<p role="status">Loading signed result…</p>}>
            <SignedResult
              key={study.id}
              desk={desk}
              study={study}
              dirty={trackChanges}
              save={(plan) => setPlans((old) => ({ ...old, [study.id]: plan }))}
            />
          </Suspense>
        ) : page === "Home" ? (
          <Home desk={desk} queueReady={!queue.error} />
        ) : page === "Consultation" ? (
          <Suspense fallback={<p role="status">Loading consultations…</p>}>
            <Consultations
              studiesLoading={reports.loading || queue.loading}
              studiesError={Boolean(reports.error || queue.error)}
              retryStudies={() => { void reports.reload(); void queue.reload(); }}
              error={sessions ? "" : sessionError} key={consultationView} desk={desk} selected={selected} select={select} />
          </Suspense>
        ) : page === "My schedule" ? (
          <Suspense fallback={<p role="status">Loading schedule…</p>}>
            <Schedule desk={desk} />
          </Suspense>
        ) : (
          <StudyList key={page} desk={desk} cases={page === "Cases"} queueReady={!queue.error} />
        )}
      </main>
      {request !== undefined && (
        <Suspense fallback={<p role="status">Opening consultation request…</p>}>
          <RequestDialog desk={desk} initial={request} close={() => setRequest(undefined)} />
        </Suspense>
      )}
    </AppShell>
  );
}
