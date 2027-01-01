import { useEntrance } from "./useEntrance";
import "./consultation.css";
import "./consultation-lobby.css";
import { useEffect, useMemo, useState } from "react";
import type { ClinicalRole, Consultationession } from "../../types/consultation.types";
import {
  CLOSED_CONSULTATION_STATUSES,
  displayTriggerReason,
  sameClinician,
} from "../../types/consultation.types";
import {
  assignConsultation,
  enterConsultationLobby,
  fetchCurrentUser,
  listConsultation,
  listDirectoryUsers,
  listSignedStudies,
  listStudies,
} from "../../services/workspaceApi";
import type { DirectoryUser, SessionProfile } from "../../types/account.types";
import { ConsultationRequestForm, StudyCaseField } from "./ConsultationRequestForm";

type Props = {
  role: ClinicalRole;
  onOpenSession: (consultationId: string) => void;
  notify?: (message: string) => void;
  /** Standing Chairman: may open an emergency room for a Critical study without HoD assignment. */
  canStartEmergency?: boolean;
};

type StudyOption = {
  series_urls?: Record<string, string>;
  id: string;
  patient?: string;
  volume?: number;
  territory?: string;
  side?: string;
  status?: string;
};

type SessionFilter = "all" | "assigned" | "sign" | "needs" | "live" | "closed";

function hasSeries(study: StudyOption) {
  return !study.series_urls || ["dwi", "adc", "flair"].every(key => study.series_urls?.[key]);
}

function isClosed(status: Consultationession["status"]) {
  return CLOSED_CONSULTATION_STATUSES.includes(status);
}

function sessionBucket(status: Consultationession["status"]): SessionFilter | undefined {
  if (status === "PENDING_ASSIGNMENT") return "needs";
  if (isClosed(status)) return "closed";
  if (status === "LIVE") return "live";
  if (status === "AWAITING_CONCLUSION") return "sign";
  if (["ASSIGNED", "WAITING", "SCHEDULED"].includes(status)) return "assigned";
}

export function ConsultationLobby({
  role,
  onOpenSession,
  notify,

}: Props) {
  const [sessions, setSessions] = useState<Consultationession[]>([]);
  const [doctors, setDoctors] = useState<DirectoryUser[]>([]);
  const [studies, setStudies] = useState<StudyOption[]>([]);
  const [studyId, setStudyId] = useState("");
  const [loading, setLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState("");
  const [studiesLoading, setStudiesLoading] = useState(true);
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [studiesError, setStudiesError] = useState("");
  const [directoryError, setDirectoryError] = useState("");
  const [currentUserError, setCurrentUserError] = useState("");
  const [studyReload, setStudyReload] = useState(0);
  const [currentUser, setCurrentUser] = useState<SessionProfile | null>(null);
  const [filter, setFilter] = useState<SessionFilter>("all");
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [assignmentBusy, setAssignmentBusy] = useState(false);
  const [chairmanId, setChairmanId] = useState("");
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const actor = {
    id: currentUser?.id ?? "",
    username: currentUser?.username ?? "",
    employeeId: currentUser?.employee_id ?? "",
  };
  // Only radiologists request rooms (UC-13). Physicians join; the Head of Department assigns.
  const canCreate = role === "radiologist";
  const canAssign = role === "hod";

  const refresh = async () => {
    setLoading(true);
    setSessionsError("");
    try {
      const data = await listConsultation<Consultationession>();
      setSessions(Array.isArray(data) ? data : []);
    } catch (cause) {
      setSessions([]);
      setSessionsError(cause instanceof Error ? cause.message : "Could not load consultation sessions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
    const update = () => {
      if (document.hidden) return;
      void listConsultation<Consultationession>().then(rows => {
        if (Array.isArray(rows)) { setSessions(rows); setSessionsError(""); }
      }).catch(() => setSessionsError("Could not refresh sessions."));
    };
    const timer = window.setInterval(update, 15000);
    window.addEventListener("focus", update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, []);

  useEffect(() => {
    void fetchCurrentUser()
      .then(setCurrentUser)
      .catch((cause: unknown) => {
        setCurrentUserError(
          cause instanceof Error ? cause.message : "Could not identify the signed-in user.",
        );
      });
  }, []);

  useEffect(() => {
    if (!canCreate) return;
    let active = true;
    setStudiesLoading(true);
    setStudiesError("");
    void Promise.all([listStudies<StudyOption>(), listSignedStudies<StudyOption>()])
      .then(([activeStudies, signed]) => {
        const merged = new Map<string, StudyOption>();
        for (const study of [...(activeStudies || []), ...(signed || [])]) {
          if (study?.id) merged.set(study.id, study);
        }
        const rows = [...merged.values()];
        if (active) {
          setStudies(rows);
          setStudyId((current) => rows.some((study) => study.id === current) ? current : rows.find(hasSeries)?.id ?? rows[0]?.id ?? "");
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setStudies([]);
          setStudyId("");
          setStudiesError(cause instanceof Error ? cause.message : "Could not load studies from the API.");
        }
      }).finally(() => {
        if (active) setStudiesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canCreate, studyReload]);

  useEffect(() => {
    if (!canAssign) return;
    let active = true;
    void listDirectoryUsers()
      .then((rows) => {
        const clinicians = (rows || []).filter((user) => /radiolog|physician/i.test(user.role ?? ""));
        if (active) setDoctors(clinicians);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setDoctors([]);
        setDirectoryError(cause instanceof Error ? cause.message : "Could not load the hospital directory.");
      }).finally(() => {
        if (active) setDirectoryLoading(false);
      });
    return () => { active = false; };
  }, [canAssign]);

  const visible = useMemo(
    () => sessions
      .filter((session) => filter === "all" || sessionBucket(session.status) === filter)
      .sort((a, b) => Number(b.status === "LIVE") - Number(a.status === "LIVE")),
    [sessions, filter],
  );

  const openSession = async (session: Consultationession) => {
    if (!isClosed(session.status) && session.status !== "AWAITING_CONCLUSION" && session.status !== "PENDING_ASSIGNMENT") {
      try {
        await enterConsultationLobby(session.id);
      } catch (cause) {
        notify?.(cause instanceof Error ? cause.message : "Could not enter the consultation lobby.");
        return;
      }
    }
    onOpenSession(session.id);
  };

  const lobby = useEntrance<HTMLDivElement>();
  const sessionFilters = (
    <div className="cx-filters" role="group" aria-label="Filter sessions">
      {([
        ["all", "All"], ["needs", "Waiting for chair"], ["assigned", "Assigned"], ["live", "Live"], ["sign", "Awaiting sign-off"], ["closed", sessions.some(s => s.status === "CANCELLED" || s.status === "ENDED_WITHOUT_CONSENSUS") ? "Closed" : "Finalized"],
      ] as const).filter(([id]) => id === filter || !["assigned","sign"].includes(id) || sessions.some(item => sessionBucket(item.status) === id)).map(([id, label]) => (
        <button key={id} type="button" className={filter === id ? "active" : ""}
          aria-pressed={filter === id} onClick={() => setFilter(id)}>
          {label}
          {!loading && !sessionsError && <span>{id === "all" ? sessions.length : sessions.filter(item => sessionBucket(item.status) === id).length}</span>}
        </button>
      ))}
    </div>
  );

  const intro = role === "hod" ? "Assign a chair and panel to requested rooms."
    : canCreate ? "Join a live session or request a review of an MRI study."
    : "Open your assigned consultations.";

  return (
    <div ref={lobby} className="cx-lobby">
      <header data-cx-enter className="rad-page-head">
        <div className="rad-page-heading">
          <h1>Consultation</h1>
          <p>{intro}</p>
        </div>
        {canCreate && <a className="cx-jump" href="#cx-request">Request consultation</a>}
      </header>
      <div data-cx-enter className="cx-columns">
        <section className="cx-panel cx-sessions" aria-labelledby="consultation-sessions-title">
          <h2 id="consultation-sessions-title">Consultation sessions</h2>
          {sessionFilters}
          <div aria-busy={loading}>
            {currentUserError && <p className="muted-line" role="alert">{currentUserError}</p>}
            {loading && <div className="cx-loading" role="status">Loading consultation sessions…</div>}
            {canAssign && directoryLoading && <p className="muted-line" role="status">Loading clinicians…</p>}
            {canAssign && !directoryLoading && !directoryError && !doctors.length && (
              <p className="muted-line" role="status">No clinicians available for assignment.</p>
            )}
            {canAssign && directoryError && (
              <p className="muted-line" role="alert">
                Could not load clinicians for assignment: {directoryError}
              </p>
            )}
            {sessionsError && (
              <p className="muted-line" role="alert">
                Could not load consultation sessions: {sessionsError}
                <button type="button" className="secondary-button small" onClick={() => void refresh()}>
                  Retry
                </button>
              </p>
            )}

            <ul className="cx-rows">
              {!loading && !sessionsError && visible.map((session) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  role={role}
                  actor={actor}
                  canAssign={canAssign}
                  assigning={assigningId === session.id}
                  doctors={doctors}
                  chairmanId={chairmanId}
                  participantIds={participantIds}
                  busy={assignmentBusy}
                  onAssign={() => {
                    setAssigningId(session.id);
                    setChairmanId("");
                    setParticipantIds([]);
                  }}
                  onCancelAssign={() => setAssigningId(null)}
                  onChairman={setChairmanId}
                  onToggleParticipant={(id, checked) => {
                    setParticipantIds((current) =>
                      checked ? [...current, id] : current.filter((item) => item !== id),
                    );
                  }}
                  onConfirmAssign={async () => {
                    if (!chairmanId || assignmentBusy) return;
                    setAssignmentBusy(true);
                    try {
                      const updated = (await assignConsultation(session.id, {
                        chairman_user_id: chairmanId,
                        participant_user_ids: participantIds.filter((id) => id !== chairmanId),
                      })) as Consultationession | null;
                      if (!updated) throw new Error("API offline");
                      notify?.(`Chairman assigned for ${updated.id}. Invitations sent.`);
                      setAssigningId(null);
                      await refresh();
                    } catch (err) {
                      notify?.(err instanceof Error ? err.message : "Assignment failed");
                    } finally {
                      setAssignmentBusy(false);
                    }
                  }}
                  onOpen={() => void openSession(session)}
                />
              ))}
              {!loading && !sessionsError && visible.length === 0 && (
                <li className="cx-empty" role="status">
                  {sessions.length ? "No sessions match this filter." : "No consultations yet."}
                </li>
              )}
            </ul>
          </div>
        </section>
        {canCreate && <section className="cx-panel" id="cx-request" tabIndex={-1}>
          <h2>Request consultation</h2>
          <ConsultationRequestForm
            studyId={studyId}
            variant="lobby"
            notify={notify}
            onCreated={async (created) => {
              if (created.reopened) return openSession(created);
              notify?.(`${created.id} created. Waiting for the Head of Department to assign a Chairman.`);
              await refresh();
            }}
            studyField={(busy, invalid) => (
              <StudyCaseField
                studies={studies}
                value={studyId}
                onChange={setStudyId}
                busy={busy}
                invalid={invalid}
                loading={studiesLoading}
                error={studiesError}
                onRetry={() => setStudyReload((value) => value + 1)}
              />
            )}
          />
        </section>}
      </div>
    </div>
  );
}

function urgencyOf(session: Consultationession) {
  return session.trigger_reason.match(/^(Critical|Priority|Routine)\. /)?.[1] || session.study_priority;
}

function Urgency({session}: {session: Consultationession}) {
  const urgency = urgencyOf(session);
  return urgency ? <span className="cx-urgency" data-level={urgency}>{urgency === "Critical" ? "Emergency" : urgency === "Priority" ? "Urgent" : urgency}</span> : null;
}

const sessionDate = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" });
const sessionTime = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

function SessionTime({ session }: { session: Consultationession }) {
  const value = session.started_at || session.scheduled_at || session.created_at;
  if (!value || !Number.isFinite(Date.parse(value))) return <span className="cx-time">Time unavailable</span>;
  const date = new Date(value);
  return (
    <time className="cx-time" dateTime={value}>
      <span>{session.started_at ? "Started" : session.scheduled_at ? "Scheduled" : "Requested"}</span>
      <strong>{sessionTime.format(date)}</strong>
      <span>{sessionDate.format(date)}</span>
    </time>
  );
}

function SessionCard({
  session,
  role,
  actor,
  canAssign,
  assigning,
  doctors,
  chairmanId,
  participantIds,
  busy,
  onAssign,
  onCancelAssign,
  onChairman,
  onToggleParticipant,
  onConfirmAssign,
  onOpen,
}: {
  session: Consultationession;
  role: ClinicalRole;
  actor: { id: string; username: string; employeeId: string };
  canAssign: boolean;
  assigning: boolean;
  doctors: DirectoryUser[];
  chairmanId: string;
  participantIds: string[];
  busy: boolean;
  onAssign: () => void;
  onCancelAssign: () => void;
  onChairman: (id: string) => void;
  onToggleParticipant: (id: string, checked: boolean) => void;
  onConfirmAssign: () => void;
  onOpen: () => void;
}) {
  const chair = session.members.find((member) => member.role_in_session === "Chair");
  const isChair =
    sameClinician(actor, chair) ||
    session.members.some(
      (member) => member.role_in_session === "Chair" && sameClinician(actor, member),
    );
  const isMember = session.members.some((member) => sameClinician(actor, member));
  const inRoom = session.members.filter((member) => member.presence === "IN_ROOM").length;
  const closed = isClosed(session.status);
  const needsChair = session.status === "PENDING_ASSIGNMENT";
  const live = session.status === "LIVE";
  const steps = ["Requested", "Chair assigned", "Live", "Consensus"];
  const reached = session.status === "COMPLETED" || session.status === "FINALIZED" ? 4
    : live || session.status === "AWAITING_CONCLUSION" ? 3
    : chair && !needsChair ? 2 : 1;


  let actionLabel = "Enter waiting room";
  let actionClass = "secondary-button";
  let action: (() => void) | null = onOpen;

  if (closed) {
    actionLabel = "View summary";
  } else if (session.status === "AWAITING_CONCLUSION" && (isMember || canAssign)) {
    actionLabel = isChair ? "Review and sign" : "View summary";
  } else if (needsChair && canAssign) {
    actionLabel = "Assign chair and invite";
    actionClass = "primary-button";
    action = onAssign;
  } else if (needsChair) {
    actionLabel = "Open";
  } else if (live && isChair) {
    actionLabel = "Join consultation";
    actionClass = "primary-button";
  } else if (!live && isChair) {
    actionLabel = "Start as chair";
    actionClass = "primary-button";
  } else if (isMember) {
    actionLabel = live ? "Join consultation" : "Enter waiting room";
    actionClass = live ? "primary-button" : "secondary-button";
  } else {
    actionLabel = "Not invited";
    action = null;
  }

  return (
    <li className="consultation-card">
      <SessionTime session={session} />
      <div className="cx-case">
        <div className="cx-case-heading">
          <strong>{session.study_id}</strong>
          <Urgency session={session} />
        </div>
        <span>{session.id}</span>
        <p>{session.conclusion ? "Consensus: " + session.conclusion : displayTriggerReason(session.trigger_reason).replace(/^(Critical|Priority|Routine)\. /, "")}</p>
        <div className="cx-panelists">
          <span>{chair && !needsChair ? "Chair: " + chair.display_name : "No chair assigned"}</span>
          <span className="cx-invited">
            {session.members.slice(0, 3).map(member => (
              <span key={member.user_id} title={member.display_name}>{member.initials}</span>
            ))}
            {session.members.length} invited
          </span>
        </div>
      </div>
      <div className="cx-action">
        <SessionBadge status={session.status} inRoom={inRoom} />
        <button type="button" className={actionClass} disabled={!action} onClick={() => action?.()}>
          {actionLabel}
        </button>
      </div>
      {session.status !== "DRAFT" && session.status !== "CANCELLED" && session.status !== "ENDED_WITHOUT_CONSENSUS" && (
        <details className="cx-progress">
          <summary>Session progress</summary>
          <ol>
            {steps.map((step, index) => (
              <li key={step} data-reached={index < reached} aria-current={index === reached - 1 ? "step" : undefined}>{step}</li>
            ))}
          </ol>
        </details>
      )}
      {assigning && (
        <form
          className="assign-chairman-form"
          onSubmit={(event) => {
            event.preventDefault();
            onConfirmAssign();
          }}
        >
          <label>
            Chairman
            <select value={chairmanId} onChange={(event) => onChairman(event.target.value)} required>
              <option value="">Select the Chairman</option>
              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.display_name} - {doctor.employee_id}
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend>Invite clinicians</legend>
            <ul className="doctor-check-list">
              {doctors
                .filter((doctor) => doctor.id !== chairmanId)
                .map((doctor) => (
                  <li key={doctor.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={participantIds.includes(doctor.id)}
                        onChange={(event) => onToggleParticipant(doctor.id, event.target.checked)}
                      />
                      <span>
                        {doctor.display_name} ({doctor.employee_id})
                      </span>
                    </label>
                  </li>
                ))}
            </ul>
          </fieldset>
          <div className="modal-actions">
            <button type="button" className="ghost-button" onClick={onCancelAssign}>
              Cancel
            </button>
            <button type="submit" className="primary-button" disabled={busy || !chairmanId}>
              {busy ? "Assigning…" : "Confirm assignment"}
            </button>
          </div>
        </form>
      )}
    </li>
  );
}

function SessionBadge({ status, inRoom }: { status: Consultationession["status"]; inRoom: number }) {
  if (status === "PENDING_ASSIGNMENT") return <span className="cx-waiting">Waiting for chair</span>;
  if (status === "LIVE") {
    return (
      <span className="cx-live">
        <i />
        Live, {inRoom} in room
      </span>
    );
  }
  if (isClosed(status)) return <span className="cx-closed">{status === "CANCELLED" ? "Cancelled" : status === "ENDED_WITHOUT_CONSENSUS" ? "No consensus" : "Finalized"}</span>;
  if (status === "AWAITING_CONCLUSION") return <span className="cx-waiting">Awaiting sign-off</span>;
  return <span>{status === "ASSIGNED" ? "Assigned" : status === "SCHEDULED" ? "Scheduled" : status === "DRAFT" ? "Draft" : "Waiting"}</span>;
}
