import { ErrorState, PageHeader } from "../shared/ClinicalFeedback";
import { StatCard } from "../shared/ClinicalCharts";
import { AppShell } from "../shared/AppShell";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { LiveKitJoinPayload } from "../../types/consultation.types";
import { CornerstoneMaskViewer, Icon, PagePager, PriorityBadge, type NotifyFn } from "../shared/WorkspacePrimitives";
import { useStudies, mapLiveStudy, type LiveStudy } from "../../hooks/useStudies";
import type { SessionProfile } from "../../types/account.types";
import { listConsultation } from "../../services/workspaceApi";
import { ConsultationStatusLabel, type Consultationession } from "../../types/consultation.types";
import { sexInitial, territoryPhrase } from "../../utils/studyPresentation";

import "./radiologist-portal.css";

import { downloadSignedReport, initialPage, savePage } from "@/services/workspaceApi";
const CaseWorkspace = lazy(() => import("./CaseWorkspace").then((module) => ({ default: module.CaseWorkspace })));
const SignedWorklistCase = lazy(() => import("./SignedWorklistCase").then((module) => ({ default: module.SignedWorklistCase })));
const VirtualReviewRoom = lazy(() => import("../consultation/VirtualReviewRoom").then((module) => ({ default: module.VirtualReviewRoom })));
const ConsultationDesk = lazy(() => import("../consultation/ConsultationDesk").then((module) => ({ default: module.ConsultationDesk })));
const RadiologistScheduleView = lazy(() => import("./ShiftCalendar").then((module) => ({ default: module.RadiologistScheduleView })));
const RequestConsultationDialog = lazy(() => import("../consultation/RequestConsultationDialog").then((module) => ({ default: module.RequestConsultationDialog })));
const ReportCorrespondence = lazy(() => import("../shared/ReportCorrespondence").then((module) => ({ default: module.ReportCorrespondence })));
type Page = "Home" | "Worklist" | "Reports" | "Consultation" | "Schedule";
type WorkFilter = "Needs a closer look" | "Pending" | "Drafts" | "Signed today" | "Manual read";
const WORKLIST_PAGE_SIZE = 10;
const LEGAL = "Automated preliminary measurements. Must be verified and signed off by a qualified radiologist or neurologist before any clinical decision.";
const pages = [
  { name: "Home", icon: "grid" },
  { name: "Worklist", icon: "activity" },
  { name: "Reports", icon: "file" },
  { name: "Consultation", icon: "people" },
  { name: "Schedule", icon: "calendar" },
] as const;
const sortOptions = [
  { value: "time", label: "Time left" },
  { value: "arrival", label: "Arrival" },
  { value: "volume", label: "Lesion volume" },
] as const;

function WorklistSort({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const menuRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) menuRef.current?.removeAttribute("open");
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);
  return <div className="rad-sort"><span>Sort by</span><details ref={menuRef} className="rad-sort-menu" onKeyDown={(event) => {
    if (event.key === "Escape") { menuRef.current?.removeAttribute("open"); menuRef.current?.querySelector("summary")?.focus(); }
  }}>
    <summary aria-label={`Sort studies: ${sortOptions.find((option) => option.value === value)?.label ?? "Time left"}`}>
      {sortOptions.find((option) => option.value === value)?.label ?? "Time left"}
      <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="m1 1 5 5 5-5" /></svg>
    </summary>
    <div className="rad-sort-options" role="group" aria-label="Sort studies by">
      {sortOptions.map((option) => <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => {
        onChange(option.value);
        menuRef.current?.removeAttribute("open");
        menuRef.current?.querySelector("summary")?.focus();
      }}>{option.label}</button>)}
    </div>
  </details></div>;
}
const isSigned = (study: LiveStudy) => study.workflow === "Signed off" || study.reportVersion !== undefined;
const suggestionLabel = (study: LiveStudy) => {
  const value = study.implicitEvaluation?.text_classification;
  if (value === "ACCEPTED") return "Accepted";
  if (value === "REFINED") return "Adjusted";
  if (value === "OVERRIDDEN") return "Replaced";
  return "Unavailable";
};
const today = (date: string) => date ? new Date(date).toDateString() === new Date().toDateString() : false;
function countdown(seconds: number | null) {
  if (seconds === null) return "—";
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function draftSavedLabel(study: LiveStudy) {
  if (!study.updatedAt) return "Saved";
  const parsed = new Date(study.updatedAt);
  if (Number.isNaN(parsed.getTime())) return "Saved";
  return `Saved at ${parsed.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })}`;
}

function ReportNote({ text }: { text?: string }) {
  if (!text?.trim()) return <p>No signed note recorded.</p>;

  const headings = [...text.matchAll(/^(Technique|Findings|Impression|Recommendation):[ \t]*/gm)];
  if (headings[0]?.index !== 0) return <pre>{text}</pre>;

  return (
    <div className="rad-report-note">
      {headings.map((heading, index) => {
        const start = heading.index + heading[0].length;
        const section = text.slice(start, headings[index + 1]?.index).trim();
        return <section key={heading.index}><h4>{heading[1]}</h4><pre>{section}</pre></section>;
      })}
    </div>
  );
}
function reportHtml(study: LiveStudy) {
  const escape = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] || char);
  return `<!doctype html><html><head><meta charset="utf-8"><title>Diagnostic note — ${escape(study.id)}</title><style>body{font:15px/1.6 Arial,sans-serif;max-width:800px;margin:40px auto;color:#17212a}h1{font-size:24px}pre{white-space:pre-wrap;font:inherit}.meta{border-block:1px solid #ccc;padding:12px 0}footer{margin-top:32px;border-top:1px solid #ccc;padding-top:12px}</style></head><body><h1>Diagnostic note</h1><p class="meta">${escape(study.id)} - ${escape(study.patient)} - Signed ${escape(study.signed || "")}</p><pre>${escape(study.clinicalNote || "No signed note recorded.")}</pre><footer>${LEGAL}</footer></body></html>`;
}

export function RadiologistPortal({ profile, notify, onLogout, onUnsavedChange }: {
  profile: SessionProfile | null; notify: NotifyFn; onLogout: () => void; onUnsavedChange: (dirty: boolean) => void;
}) {
  const [studyId, setStudyId] = useState(() => new URLSearchParams(location.search).get("study"));
  const [page, setPage] = useState<Page>(() => initialPage(pages.map(p => p.name)));
  // Schedule needs both authorized lists for Open MRI study. The hook reuses
  // loaded records across navigation. Only Worklist polls pending inference.
  const { studies: records, loading, error, reload } = useStudies(false, true, page === "Worklist" && !studyId);
  const { studies: signedRecords, loading: signedLoading, error: signedError, reload: reloadSigned } = useStudies(true);
  const studies = useMemo(() => records.map(mapLiveStudy), [records]);
  const signedStudies = useMemo(() => signedRecords.map(mapLiveStudy).sort((a, b) => (
    (Date.parse(b.signed) || 0) - (Date.parse(a.signed) || 0)
  )), [signedRecords]);

  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const reveal = () => {
      const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
      if (active && nav.scrollWidth > nav.clientWidth) {
        nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
      }
    };
    const observer = new ResizeObserver(reveal);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [page]);

  const [room, setRoom] = useState<{ id: string; media?: LiveKitJoinPayload | null } | null>(null);
  const roomId = room?.id;
  const setRoomId = (id: string | null, media?: LiveKitJoinPayload | null) => setRoom(id ? { id, media } : null);
  const [requestStudyId, setRequestStudyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<WorkFilter>("Pending");
  const [worklistPage, setWorklistPage] = useState(1);
  const [query, setQuery] = useState("");
  const [reportQuery, setReportQuery] = useState("");
  const [sort, setSort] = useState("time");
  const [previewId, setPreviewId] = useState("");
  const [previewSlice, setPreviewSlice] = useState(0);
  const [reportPage, setReportPage] = useState(1);
  const [exportingReport, setExportingReport] = useState(false);
  const [reportId, setReportId] = useState<string | null>(null);
  const [reportComparison, setReportComparison] = useState<"ADC" | "FLAIR">("ADC");
  const [reportFilter, setReportFilter] = useState("All");
  const [consultations, setConsultations] = useState<Consultationession[]>([]);
  const [invitationId, setInvitationId] = useState("");
  const [consultationError, setConsultationError] = useState("");
  const [consultationLoading, setConsultationLoading] = useState(true);
  const [reloadRooms, setReloadRooms] = useState(0);
  const requestVersion = useRef(0);
  const showConsultations = page === "Home" || page === "Consultation";
  useEffect(() => {
    if (!showConsultations || roomId || studyId) return;
    const update = async () => {
      const version = ++requestVersion.current;
      try {
        const rows = await listConsultation<Consultationession>();
        if (version !== requestVersion.current) return;
        setConsultations(rows);
        setConsultationError("");
      } catch {
        if (version === requestVersion.current) setConsultationError("Could not load consultations.");
      } finally {
        if (version === requestVersion.current) setConsultationLoading(false);
      }
    };
    const refresh = () => { if (!document.hidden) void update(); };
    void update();
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => {
      requestVersion.current++;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [showConsultations, roomId, studyId, reloadRooms]);
  const selected = studies.find((s) => s.id === studyId) || signedStudies.find((s) => s.id === studyId);
  const showCountdown = !roomId && !selected && (page === "Home" || page === "Worklist");
  const [, tick] = useState(0);
  useEffect(() => {
    if (!showCountdown) return;
    const timer = window.setInterval(() => tick(n => n + 1), 1000);
    return () => window.clearInterval(timer);
  }, [showCountdown]);
  const now = Date.now();
  const deadline = useMemo(() => new Map(studies.map((s) => [s.id, Date.now() + Math.max(0, s.sla) * 60000])), [studies]);
  const remaining = (s: LiveStudy) => s.slaAvailable ? Math.max(0, Math.ceil(((deadline.get(s.id) || now) - now) / 1000)) : null;
  const { pending, urgent, drafts, critical, nextCritical, closer, triage } = useMemo(() => {
    const pending = studies.filter((s) => !isSigned(s));
    const due = (s: LiveStudy) => s.slaAvailable ? deadline.get(s.id) ?? Infinity : Infinity;
    const urgent = [...pending].sort((a, b) => due(a) - due(b));
    const drafts = pending.filter((s) => s.workflow === "Draft saved" || Boolean(s.clinicalNoteDraft));
    const critical = pending.filter((s) => s.status === "Critical" || s.criticalFlags.length > 0);
    const closer = pending.filter(s=>s.measurementAvailable && s.volume===0 && s.nihssAvailable && s.nihss>=15);
    const criticalSet = new Set(critical);
    const triage = [
      ["Critical",critical],
      ["Urgent",pending.filter(s=>!criticalSet.has(s)&&s.status==="Priority")],
      ["Routine",pending.filter(s=>!criticalSet.has(s)&&s.status==="Routine")]
    ] as const;
    const nextCritical = urgent.find(s => criticalSet.has(s));
    return { pending, urgent, drafts, critical, nextCritical, closer, triage };
  }, [studies, deadline]);
  const consultationStudies = useMemo(() =>
    [...new Map([...records, ...signedRecords].map(s => [s.id, s])).values()], [records, signedRecords]);
  const nextCriticalSeconds = nextCritical ? remaining(nextCritical) : null;
  const shiftTitle = critical.length > 0
    ? `${critical.length} critical ${critical.length === 1 ? "case" : "cases"} to review`
    : "No critical cases";

  const calendarDay = new Date(now).toDateString();
  const signedToday = useMemo(() => signedStudies.filter((s) => today(s.signed)), [signedStudies, calendarDay]);
  const openStudy = (id: string) => { setStudyId(id); const url = new URL(location.href); url.searchParams.set("study", id); history.replaceState({}, "", url); };
  const navigate = (next: Page) => {
    // A taller dashboard can leave the next page scrolled past its heading.
    if (next !== page) window.scrollTo({ top: 0, behavior: "instant" });
    setInvitationId("");
    savePage(next);
    setPage(next);
    setStudyId(null);
    setRoomId(null);
    setReportId(null);
    setReportPage(1);
    onUnsavedChange(false);
    const url = new URL(location.href);
    url.searchParams.delete("study");
    history.replaceState({}, "", url);
  };
  const closeStudy = () => { navigate("Worklist"); void reload(); void reloadSigned(); };
  const worklist = useMemo(() => {
    const ids = new Set(studies.map(s => s.id));
    return [...studies, ...signedStudies.filter(s => !ids.has(s.id))];
  }, [studies, signedStudies]);
  const filtered = useMemo(() => {
    if (page !== "Worklist" || selected || roomId) return [];
    const due = (s: LiveStudy) => s.slaAvailable ? deadline.get(s.id) ?? Infinity : Infinity;
    const subset = filter === "Needs a closer look" ? new Set(closer) : filter === "Drafts" ? new Set(drafts) : null;
    const search = query.toLowerCase();
    return worklist.filter((s) => {
      const matches = `${s.id} ${s.patient}`.toLowerCase().includes(search);
      if (!matches) return false;
      if (subset) return subset.has(s);
      if (filter === "Signed today") return isSigned(s) && today(s.signed);
      if (filter === "Manual read") return !isSigned(s) && (!s.measurementAvailable || !s.seriesAvailable);
      return !isSigned(s);
    }).sort((a, b) => sort === "arrival" ? a.received.localeCompare(b.received) : sort === "volume" ? b.volume - a.volume : (Number(b.status === "Critical" || b.criticalFlags.length > 0) - Number(a.status === "Critical" || a.criticalFlags.length > 0)) || due(a) - due(b));
  }, [worklist, page, selected, roomId, deadline, closer, drafts, query, filter, sort, calendarDay]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / WORKLIST_PAGE_SIZE));
  const currentPage = Math.min(worklistPage, pageCount);
  const pageStart = (currentPage - 1) * WORKLIST_PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + WORKLIST_PAGE_SIZE);
  useEffect(() => { setWorklistPage(1); }, [query, filter, sort]);
  const preview = loading || error ? undefined : pageRows.find((study) => study.id === previewId) || pageRows[0];
  const visibleReports = page !== "Reports" ? [] : signedStudies.filter((s) => `${s.id} ${s.patient}`.toLowerCase().includes(reportQuery.trim().toLowerCase()) && (reportFilter !== "Last 7 days" || Date.now() - new Date(s.signed).getTime() < 7 * 86400000) && (reportFilter !== "Peer comments" || Boolean(s.treatment)));
  const reportsPerPage = 4;
  const reportPages = Math.ceil(visibleReports.length / reportsPerPage);
  const currentReportPage = Math.max(1, Math.min(reportPage, reportPages));
  const reportStart = (currentReportPage - 1) * reportsPerPage;
  const reportRows = visibleReports.slice(reportStart, reportStart + reportsPerPage);
  const report = reportRows.find((study) => study.id === reportId) ?? reportRows[0];
  async function exportReport(study: LiveStudy) {
    if (exportingReport) return;
    setExportingReport(true);
    try {
      await downloadSignedReport(study.id, study.reportVersion);
    } catch {
      notify("Signed PDF unavailable for " + study.id + ". Please try again.");
    } finally {
      setExportingReport(false);
    }
  }
  const name = profile?.display_name || profile?.username || "Radiologist";
  const initials = profile?.initials || name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const printReport = (study: LiveStudy) => { const win = window.open("", "_blank"); if (!win) { notify("Allow pop-ups to print the report."); return; } win.document.write(reportHtml(study)); win.document.close(); win.onload = () => { win.focus(); win.print(); }; };
  const nextStudy = useMemo(() => {
  if (!selected || urgent.length <= 1) return undefined;
  const idx = urgent.findIndex((item) => item.id === selected.id);
  if (idx === -1) return urgent[0];
  return urgent[(idx + 1) % urgent.length];
}, [selected, urgent]);
  
  if (selected && !isSigned(selected)) return (
    <Suspense fallback={<p role="status">Opening study workspace…</p>}>
      <div className="radiologist-portal reading-mode">
        <CaseWorkspace onExisting={id=>{navigate("Consultation");setInvitationId(id)}} key={selected.id} userId={profile?.id} study={selected} notify={notify} onBack={closeStudy} onNext={nextStudy ? () => openStudy(nextStudy.id) : undefined} onUnsavedChange={onUnsavedChange} />
      </div>
    </Suspense>
  );
  if (selected && isSigned(selected)) return (
    <Suspense fallback={<p role="status">Opening signed report…</p>}>
      <div className="radiologist-portal reading-mode">
        <SignedWorklistCase study={selected} onBack={closeStudy} />
      </div>
    </Suspense>
  );
  if (roomId) return (
    <Suspense fallback={<p role="status">Joining consultation…</p>}>
      <div className="radiologist-portal reading-mode dark-glass">
        <VirtualReviewRoom navigate={navigate} sessionId={roomId} initialMedia={room?.media} role="radiologist" onBack={() => setRoomId(null)} notify={notify} />
      </div>
    </Suspense>
  );
  const activePage = page;
  const homeFailures = [
    !loading && error && "studies",
    !signedLoading && signedError && "signed reports",
    !consultationLoading && consultationError && "consultations",
  ].filter(Boolean);
  const retryHome = () => {
    if (!loading && error) void reload();
    if (!signedLoading && signedError) void reloadSigned();
    if (!consultationLoading && consultationError) {
      setConsultationLoading(true);
      setReloadRooms((attempt) => attempt + 1);
    }
  };
  const employeeId = profile && "employee_id" in profile ? profile.employee_id : undefined;
  const nextAppointment = page === "Home" && profile && !consultationLoading && !consultationError
    ? consultations.reduce<{ id: string; time: number } | undefined>((next, session) => {
        if (session.invitation_status || session.status === "CANCELLED") return next;
        const start = session.started_at ?? session.scheduled_at;
        if (!start) return next;
        const time = Date.parse(start);
        if (!Number.isFinite(time) || time < now || (next && next.time <= time)) return next;
        const end = session.ended_at ?? session.scheduled_end_at;
        if (end && !(Date.parse(end) > time)) return next;
        if (!session.members.some((member) =>
          member.user_id === profile.id || (employeeId && member.employee_id === employeeId)
        )) return next;
        return { id: session.id, time };
      }, undefined)
    : undefined;
  return <AppShell role="Radiologist" navRef={navRef} name={name} initials={initials} logout={onLogout} settings={()=>notify("Settings are available through your hospital account.")}
 items={pages.map(({name:item,icon})=>({label:item==="Schedule"?"My schedule":item,icon:<Icon name={icon}/>,active:item===activePage,open:()=>navigate(item),count:item==="Worklist"?pending.length:item==="Consultation"&&consultations.length?consultations.length:null}))} help={()=>notify("Contact your hospital IT service desk for help.")} context={<><div className="rad-shift">
          <strong>{loading ? "Loading cases…" : error ? "Critical queue unavailable" : shiftTitle}</strong>
          {!loading && !error && nextCritical && (
            <>
              <p>{nextCriticalSeconds === null
                ? "Review deadline unavailable"
                : `Earliest case due in ${countdown(nextCriticalSeconds)}`}</p>
              <button type="button" className="rad-primary" onClick={() => openStudy(nextCritical.id)}>
                Review
              </button>
            </>
          )}
        </div>
        </>}> 
    <main className="rad-main" id="main-content" data-ui-region={page === "Home" || page === "Reports" ? "content" : undefined}>
      {page === "Home" && <>
        <PageHeader
          tag="Reading station"
          title={`Welcome back, ${name}`}
          description={loading ? "Checking your reading queue…" : error ? "Your reading queue is unavailable."
            : "Acute stroke triage queue and lesion segmentation overview."}
          titleAction={<button onClick={() => navigate("Schedule")}><Icon name="calendar"/> Open my schedule</button>}
        />
        {homeFailures.length > 0 && (
          <ErrorState message={`Could not load ${homeFailures.join(", ")}.`} retry={retryHome} />
        )}
        {!loading&&!error&&<div className="rad-stats">
          {[["Unread studies", pending.length], ["Critical", critical.length], ["Pending drafts", drafts.length],
            ["Signed today", signedLoading || signedError ? "—" : signedToday.length]].map(([label, value]) => (
            <StatCard key={label} value={value} label={String(label)} />
          ))}
        </div>}
        <div className="rad-home-grid">
          <div>
            <section className="rad-card">
              <h2>Priority cases</h2>
              {loading ? <p role="status">Loading studies…</p> : error ? (
                <p>Priority cases unavailable.</p>
              ) : urgent.length ? urgent.slice(0, 3).map((study) => (
                <div className="rad-row rad-urgent-row" key={study.id}>
                  <div>
                    <strong>{study.id}</strong>
                    <small>{study.patient}, {study.age ?? "?"}{sexInitial(study.sex)} - {territoryPhrase(study)} - NIHSS {study.nihssAvailable ? study.nihss : "—"}</small>
                  </div>
                  <time className={(remaining(study) ?? Infinity) < 600 ? "critical" : undefined}>{countdown(remaining(study))}</time>
                  <button onClick={() => openStudy(study.id)}>Review</button>
                </div>
              )) : <p>No studies waiting for review.</p>}
            </section>
            <section className="rad-card">
              <h2>Pending drafts</h2>
              {loading ? <p role="status">Loading drafts…</p>
                : error ? <p>Drafts unavailable.</p>
                : drafts.length ? drafts.slice(0, 3).map((study) => (
                <div className="rad-row" key={study.id}>
                  <div><strong>{study.id}</strong><small>{draftSavedLabel(study)}</small></div>
                  <button onClick={() => openStudy(study.id)}>Continue</button>
                </div>
              )) : <p>No unfinished drafts.</p>}
              {!loading && !error && drafts.length > 3 && (
                <div className="rad-head-actions">
                  <button onClick={() => { setFilter("Drafts"); setQuery(""); setWorklistPage(1); navigate("Worklist"); }}>View all drafts</button>
                </div>
              )}
            </section>
          </div>
          <div>
            <section className="rad-card">
              <h2>Consultations</h2>
              {consultationLoading ? <p role="status">Loading consultations…</p>
                : consultationError ? <p>Consultations unavailable.</p>
                : consultations.length ? consultations.slice(0, 3).map((room) => (
                  <div className="rad-row rad-compact-row" key={room.id}>
                    <div><strong>{room.id}</strong>{room.status === "LIVE" && <small>Live</small>}</div>
                    {room.invitation_status ? <button onClick={() => { navigate("Consultation"); setInvitationId(room.id); }}>View invitation</button> : room.status === "LIVE" ? <button onClick={() => setRoomId(room.id)}>Join</button>
                      : <span>{ConsultationStatusLabel(room.status)}</span>}
                  </div>
                )) : <p>No consultations to show.</p>}
            </section>
            <section className="rad-card">
              <h2>Recently signed</h2>
              {signedLoading ? <p role="status">Loading reports…</p>
                : signedError ? <p>Signed reports unavailable.</p>
                : signedStudies.length ? signedStudies.slice(0, 3).map((study) => (
                  <div className="rad-row rad-compact-row" key={study.id}>
                    <div><strong>{study.id}</strong><small>{suggestionLabel(study)}</small></div>
                    <time dateTime={study.signed}>{new Date(study.signed).toLocaleString([], today(study.signed)
                      ? { hour: "2-digit", minute: "2-digit" } : { month: "short", day: "numeric" })}</time>
                  </div>
                )) : <p>No signed reports.</p>}
            </section>
            <section className="rad-card">
              <h2>Physician feedback</h2>
              {signedLoading ? <p role="status">Loading feedback…</p>
                : signedError ? <p>Feedback unavailable.</p>
                : <p>No new feedback on your signed reports.</p>}
            </section>
          </div>
        </div>
      </>}
        {page === "Worklist" && <>
          <header className="rad-page-head" data-ui-region="header">
            <div className="rad-page-heading">
              <h1>Worklist</h1>
              <p>Prioritize assigned studies and preview their MRI series before opening a case.</p>
            </div>
          </header>
          {!loading && !error && (
            <div className="rad-triage">
              <section className="rad-card">
                <h2>Triage by urgency <small>{pending.length} unread {pending.length === 1 ? "study" : "studies"}</small></h2>
                <div>
                  {triage.map(([label, group]) => {
                    const times = group.map(remaining).filter((t): t is number => t != null);
                    return (
                      <div key={label}>
                        <span>{label}</span>
                        <strong>{group.length}</strong>
                        <small>Earliest read within {countdown(times.length ? Math.min(...times) : null)}</small>
                      </div>
                    );
                  })}
                </div>
              </section>
              <section className="rad-card">
                <h2>Needs a closer look</h2>
                <p>Zero measured volume, NIHSS 15 or higher <strong>{closer.length}</strong></p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setFilter(filter === "Needs a closer look" ? "Pending" : "Needs a closer look");
                  }}
                >
                  {filter === "Needs a closer look" ? "Show pending" : "Filter worklist"}
                </button>
              </section>
            </div>
          )}
          <div className="rad-controls rad-page-controls rad-worklist-controls" data-ui-region="toolbar">
            <div className="rad-tabs" role="group" aria-label="Filter studies">
              {(["Pending", "Drafts", "Signed today", "Manual read"] as WorkFilter[]).map((item) => (
                <button
                  key={item}
                  className={filter === item ? "active" : ""}
                  onClick={() => setFilter(item)}
                  title={item === "Manual read" ? "Could not process; read manually" : undefined}
                  aria-pressed={filter === item}
                >
                  {item} <b>{item === "Pending" ? pending.length
                    : item === "Drafts" ? drafts.length
                    : item === "Signed today" ? signedToday.length
                    : studies.filter((s) => !s.measurementAvailable || !s.seriesAvailable).length}</b>
                </button>
              ))}
            </div>
            <WorklistSort value={sort} onChange={setSort} />
            <label className="rad-worklist-search">
              <input
                type="search"
                aria-label="Search by study or patient ID"
                placeholder="Search study or patient ID"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          <div className="rad-work-grid">
            <section className="rad-card" aria-label="Worklist results">
              {loading ? <p className="rad-empty" role="status">Loading worklist…</p> : error ? <ErrorState message="Could not load worklist." retry={() => void reload()}/> : filtered.length ? <>
                <div className="rad-table-scroll" role="region" aria-label="Assigned studies table" tabIndex={0}>
                  <table>
                    <thead><tr><th>Study</th><th>Priority</th><th>Since onset</th><th>NIHSS</th><th>Volume</th><th>Territory</th><th>Read within</th></tr></thead>
                    <tbody>{pageRows.map((s) => (
                      <tr
                        key={s.id}
                        className={preview?.id === s.id ? "selected" : ""}
                        onClick={() => setPreviewId(s.id)}
                        onDoubleClick={() => openStudy(s.id)}
                      >
                        <td>
                          <button
                            type="button"
                            className="rad-study-select"
                            aria-label={`Preview study ${s.id}`}
                            aria-pressed={preview?.id === s.id}
                          >
                            {s.id}
                          </button>
                          <small>{s.patient} - {s.age ?? "?"}{sexInitial(s.sex)}</small>
                          {s.inferenceStatus && <small>{s.inferenceMode === "comparison" ? "Comparison" : "Inference"} · {s.inferenceStatus}</small>}
                        </td>
                        <td><PriorityBadge status={s.criticalFlags.length ? "Critical" : s.status} /></td>
                        <td>{s.onset}</td>
                        <td>{s.nihssAvailable ? s.nihss : "—"}</td>
                        <td>{s.measurementAvailable ? `${s.volume.toFixed(2)} mL` : "Unavailable"}</td>
                        <td>{territoryPhrase(s)}</td>
                        <td className={(remaining(s) ?? Infinity) < 600 ? "critical" : ""}>{countdown(remaining(s))}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
                {pageCount > 1 && (
                  <PagePager
                    label="Study pages"
                    page={currentPage}
                    pageCount={pageCount}
                    summary={`${pageStart + 1}–${pageStart + pageRows.length} of ${filtered.length}`}
                    onPrev={() => setWorklistPage(currentPage - 1)}
                    onNext={() => setWorklistPage(currentPage + 1)}
                  />
                )}
              </> : <p className="rad-empty">No studies match this view.</p>}
            </section>
            {!error && <aside className="rad-card rad-preview" data-ui-region="detail">
              {preview ? <>
                <div className="rad-preview-title"><h2>{preview.id}</h2><PriorityBadge status={preview.status} /></div>
                <div className="rad-preview-scan" aria-label="DWI preview">
                  {preview.seriesAvailable ? (
                    <Suspense fallback={<span>Loading DWI…</span>}>
                      <CornerstoneMaskViewer
                        key={[preview.id, preview.inferenceStatus, preview.updatedAt].join(":")}
                        studyId={preview.id}
                        volumeMl={preview.volume}
                        side={preview.side}
                        territory={preview.territory}
                        clusters={preview.clusters}
                        tool="Select"
                        showMask={true}
                        showHeatmap={false}
                        overlayOpacity={80}
                        layout="single"
                        activeSequence={0}
                        slice={previewSlice}
                        onSliceChange={setPreviewSlice}
                        onDepthChange={(depth) => setPreviewSlice(Math.floor(depth / 2))}
                        onMaskChange={() => {}}
                        onHistoryChange={() => {}}
                      />
                    </Suspense>
                  ) : <span>Images unavailable for preview</span>}
                </div>
                <dl>
                  {[
                    ["Patient", `${preview.patient} - ${preview.age ?? "?"}${sexInitial(preview.sex)}`],
                    ["Symptoms", preview.pacsNote || "Not recorded"],
                    ["Sequences", preview.seriesAvailable ? "DWI - ADC - FLAIR" : `Missing ${preview.missingModalities.join(", ")}`],
                    ["Image quality", preview.qcStatus || "Not recorded"],
                  ].map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}
                </dl>
                <button className="rad-primary" onClick={() => openStudy(preview.id)}>Start reviewing</button>
              </> : <p>Select a study to see details.</p>}
            </aside>}
          </div>
        </>}
      {page === "Reports" && <>
        <header className="rad-page-head" data-ui-region="header">
          <div className="rad-page-heading">
            <h1>Reports</h1>
            <p>Review signed diagnostic notes, archived outlines, and physician feedback.</p>
          </div>
          {report && !signedLoading && !signedError && <div className="rad-head-actions">
            <button onClick={() => printReport(report)}>Print</button>
            <button className="rad-primary" disabled={exportingReport} onClick={() => exportReport(report)}>
              {exportingReport ? "Exporting…" : "Export PDF"}
            </button>
          </div>}
        </header>
        <div className="rad-controls rad-page-controls" data-ui-region="toolbar">
          <div className="rad-tabs" role="group" aria-label="Filter reports">
            {["All", "Peer comments", "Last 7 days"].map((item) => (
              <button key={item} className={reportFilter === item ? "active" : ""} aria-pressed={reportFilter === item}
                onClick={() => { setReportFilter(item); setReportPage(1); }}>{item}</button>
            ))}
          </div>
          <label className="rad-worklist-search rad-report-search">
            <input type="search" aria-label="Search reports" placeholder="Search study or patient ID"
              value={reportQuery} onChange={(event) => { setReportQuery(event.target.value); setReportPage(1); }} />
          </label>
        </div>
        {signedLoading ? <p role="status">Loading reports…</p> : signedError ? (
          <ErrorState message="Could not load reports." retry={() => void reloadSigned()}/>
        ) : !report ? <p className="rad-card">No signed reports match this view.</p> : (
          <div className="rad-report-grid">
            <aside className="rad-card rad-report-list" data-ui-region="detail" aria-labelledby="signed-reports-title">
              <h2 id="signed-reports-title">Signed reports</h2>
              <ul>
                {reportRows.map((study) => (
                  <li key={study.id}>
                    <button type="button" aria-current={study.id === report.id ? "true" : undefined}
                      onClick={() => setReportId(study.id)}>
                      <span><strong>{study.id}</strong><time dateTime={study.signed}>{new Date(study.signed).toLocaleString([], {dateStyle: "medium", timeStyle: "short"})}</time></span>
                      <span>{suggestionLabel(study)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {reportPages > 1 && (
                <PagePager
                  label="Signed report pages"
                  page={currentReportPage}
                  pageCount={reportPages}
                  summary={`${reportStart + 1}–${reportStart + reportRows.length} of ${visibleReports.length}`}
                  onPrev={() => setReportPage(currentReportPage - 1)}
                  onNext={() => setReportPage(currentReportPage + 1)}
                />
              )}
            </aside>
            <article className="rad-card rad-report" aria-labelledby="active-report-title">
              <h2 id="active-report-title">{report.id} - Signed off</h2>
              {report.seriesAvailable && report.reportVersion !== undefined && (
                <div className="rad-report-comparison" data-comparison={reportComparison}>
                  <div className="rad-report-sequences" role="group" aria-label="Report MRI comparison">
                    {(["ADC", "FLAIR"] as const).map((modality) => (
                      <button key={modality} type="button" aria-pressed={reportComparison === modality}
                        onClick={() => setReportComparison(modality)}>DWI + {modality}</button>
                    ))}
                  </div>
                  <div className="rad-report-scans">
                  <Suspense fallback={<p role="status">Loading images…</p>}>
                    <CornerstoneMaskViewer key={report.id} studyId={report.id} signed reportVersion={report.reportVersion}
                      volumeMl={report.volume} side={report.side} territory={report.territory} clusters={report.clusters}
                      tool="Select" showMask={report.hasSignedMask} showHeatmap={false} overlayOpacity={80}
                      layout="triple" activeSequence={0} slice={previewSlice} onSliceChange={setPreviewSlice}
                      onDepthChange={(depth) => setPreviewSlice(Math.floor(depth / 2))} onMaskChange={() => {}} onHistoryChange={() => {}} />
                  </Suspense>
                  </div>
                </div>
              )}
              <dl className="rad-report-meta">
                <div><dt>Signed by</dt><dd>{report.signer || "Unavailable"}</dd></div>
                <div><dt>Report version</dt><dd>{report.reportVersion ?? "Unavailable"}</dd></div>
                <div><dt>Outline agreement</dt><dd>{report.implicitEvaluation?.mask_dice_score == null ? "Unavailable" : `${Math.round(report.implicitEvaluation.mask_dice_score * 100)}%`}</dd></div>
                <div><dt>Volume change</dt><dd>{report.implicitEvaluation?.mask_volume_delta_ml == null ? "Unavailable" : `${report.implicitEvaluation.mask_volume_delta_ml.toFixed(2)} mL`}</dd></div>
              </dl>
              <h3>Diagnostic note</h3>
              <ReportNote text={report.clinicalNote} />
              <Suspense fallback={<p role="status">Loading report correspondence…</p>}>
                <ReportCorrespondence signer studyId={report.id} version={report.reportVersion} />
              </Suspense>
              <p className="rad-legal">{LEGAL}</p>
              <dl className="rad-report-details">
                
                <div><dt>Audit trail</dt><dd>Signed and released - <time dateTime={report.signed}>{new Date(report.signed).toLocaleString([], {dateStyle: "medium", timeStyle: "short"})}</time></dd></div>
              </dl>
            </article>
          </div>
        )}
      </>}
      {page === "Consultation" && (
        <Suspense fallback={<p role="status">Loading consultations…</p>}>
          <ConsultationDesk
            initialId={invitationId}
            sessions={consultations} error={consultationError} loading={consultationLoading}
            retry={() => { setConsultationLoading(true); setReloadRooms(n => n + 1); }}
            studies={consultationStudies}
            studiesLoading={loading || signedLoading} studiesError={Boolean(error || signedError)}
            retryStudies={() => { void reload(); void reloadSigned(); }}
            profile={profile} openStudy={openStudy} openRoom={setRoomId} notify={notify}
            created={session => {
              requestVersion.current++;
              setConsultationLoading(false);
              setConsultationError("");
              setConsultations(rows => [session, ...rows.filter(row => row.id !== session.id)]);
            }}
          />
        </Suspense>
      )}
      {page === "Schedule" && (
        <Suspense fallback={<p role="status">Loading schedule…</p>}>
          <div className="dark-glass">
            <RadiologistScheduleView
              onBack={() => navigate("Worklist")}
              onOpenConsultation={setRoomId}
              canOpenStudy={(id) => (!loading && !error && studies.some((study) => study.id === id)) ||
                (!signedLoading && !signedError && signedStudies.some((study) => study.id === id))}
              onOpenStudy={openStudy}
            />
          </div>
        </Suspense>
      )}
    </main>
    {requestStudyId !== null && (
      <Suspense fallback={<p role="status">Opening consultation request…</p>}>
        <RequestConsultationDialog
          onExisting={id=>{navigate("Consultation");setInvitationId(id)}}
          studyId={requestStudyId}
          patient={
            studies.find((study) => study.id === requestStudyId)?.patient ??
            signedStudies.find((study) => study.id === requestStudyId)?.patient
          }
          onClose={() => setRequestStudyId(null)}
          notify={notify}
        />
      </Suspense>
    )}
  </AppShell>;
}


