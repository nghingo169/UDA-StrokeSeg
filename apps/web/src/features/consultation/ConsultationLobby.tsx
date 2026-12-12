import { useEffect, useMemo, useState } from "react";
import type { ClinicalRole, Consultationession, DirectoryUser } from "../../types/consultation.types";
import {
  CLOSED_CONSULTATION_STATUSES,
  displayTriggerReason,
  sameClinician,
} from "../../types/consultation.types";
import {
  assignConsultation,
  createConsultation,
  enterConsultationLobby,
  fetchCurrentUser,
  listConsultation,
  listDirectoryUsers,
  listSignedStudies,
  listStudies,
} from "../../services/workspaceApi";
import { ClinicalComposer } from "../shared/ClinicalComposer";

type Props = {
  role: ClinicalRole;
  onOpenSession: (consultationId: string) => void;
  notify?: (message: string) => void;
  /** Standing Chairman: may open an emergency room for a Critical study without HoD assignment. */
  canStartEmergency?: boolean;
};

type StudyOption = {
  id: string;
  patient?: string;
  volume?: number;
  territory?: string;
  side?: string;
  status?: string;
};

type SessionFilter = "all" | "needs" | "live" | "closed";

const QUICK_REASONS = [
  "Clinical–imaging mismatch",
  "Hemorrhagic transformation risk",
  "Borderline thrombectomy window",
];

function studyLabel(study: StudyOption) {
  const volume = typeof study.volume === "number" ? `${study.volume} mL` : "";
  const side = study.side?.startsWith("Left") ? "Left" : study.side?.startsWith("Right") ? "Right" : "";
  const territory =
    study.territory && study.territory !== "-"
      ? side
        ? `${side} ${study.territory}`
        : study.territory
      : study.volume === 0
        ? "No territory detected"
        : "";
  const detail = [volume, territory].filter(Boolean).join(", ");
  const identity = [study.patient?.trim(), detail ? `(${detail})` : ""].filter(Boolean).join(" ");
  return [study.id, identity].filter(Boolean).join(" — ");
}

function isClosed(status: Consultationession["status"]) {
  return CLOSED_CONSULTATION_STATUSES.includes(status);
}

function sessionBucket(status: Consultationession["status"]): SessionFilter {
  if (status === "PENDING_ASSIGNMENT") return "needs";
  if (isClosed(status)) return "closed";
  return "live";
}

export function ConsultationLobby({
  role,
  onOpenSession,
  notify,
  canStartEmergency = false,
}: Props) {
  const [sessions, setSessions] = useState<Consultationession[]>([]);
  const [doctors, setDoctors] = useState<DirectoryUser[]>([]);
  const [studies, setStudies] = useState<StudyOption[]>([]);
  const [studyId, setStudyId] = useState("");
  const [urgency, setUrgency] = useState("Critical");
  const [reasons, setReasons] = useState<string[]>(["Clinical–imaging mismatch"]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState("");
  const [studiesError, setStudiesError] = useState("");
  const [directoryError, setDirectoryError] = useState("");
  const [currentUserError, setCurrentUserError] = useState("");
  const [studyReload, setStudyReload] = useState(0);
  const [currentUser, setCurrentUser] = useState<Record<string, unknown> | null>(null);
  const [filter, setFilter] = useState<SessionFilter>("all");
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [chairmanId, setChairmanId] = useState("");
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const actor = {
    id: String(currentUser?.id || currentUser?.user_id || ""),
    username: String(currentUser?.username || ""),
    employeeId: String(currentUser?.employee_id || currentUser?.employeeId || ""),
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
  }, []);

  useEffect(() => {
    void fetchCurrentUser<Record<string, unknown>>()
      .then(setCurrentUser)
      .catch((cause: unknown) => {
        setCurrentUserError(
          cause instanceof Error ? cause.message : "Could not identify the signed-in user.",
        );
      });
  }, []);

  useEffect(() => {
    let active = true;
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
          setStudyId((current) => rows.some((study) => study.id === current) ? current : rows[0]?.id ?? "");
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setStudies([]);
          setStudyId("");
          setStudiesError(cause instanceof Error ? cause.message : "Could not load studies from the API.");
        }
      });
    return () => {
      active = false;
    };
  }, [studyReload]);

  useEffect(() => {
    if (!canAssign) return;
    void listDirectoryUsers<DirectoryUser>()
      .then((rows) => {
        const clinicians = (rows || []).filter((user) => /radiolog|physician/i.test(user.role));
        setDoctors(clinicians);
      })
      .catch((cause: unknown) => {
        setDoctors([]);
        setDirectoryError(cause instanceof Error ? cause.message : "Could not load the hospital directory.");
      });
  }, [canAssign]);

  const visible = useMemo(
    () => sessions.filter((session) => filter === "all" || sessionBucket(session.status) === filter),
    [sessions, filter],
  );

  const hasReason = reasons.length > 0 || note.trim().length > 0;
  const selectedStudy = studies.find((study) => study.id === studyId);
  const selectedStudyLabel = selectedStudy ? studyLabel(selectedStudy) : undefined;
  const triggerReason = [urgency, ...reasons, note.trim()].filter(Boolean).join(". ");
  const openSession = async (session: Consultationession) => {
    if (!isClosed(session.status) && session.status !== "PENDING_ASSIGNMENT") {
      try {
        await enterConsultationLobby(session.id);
      } catch (cause) {
        notify?.(cause instanceof Error ? cause.message : "Could not enter the consultation lobby.");
      }
    }
    onOpenSession(session.id);
  };

  const intro =
    role === "radiologist"
      ? "Request a stroke consultation or open an assigned room."
      : role === "hod"
        ? "Assign a chair and panel to requested rooms."
        : "Open your assigned consultations.";

  return (
    <div className="consultation-lobby sketch-rooms">
      <div className="sketch-top">
        <div>
          <h1>Consultation rooms</h1>
          <span className="sketch-muted">{intro}</span>
        </div>
      </div>

      {canStartEmergency && (
        <section className="panel emergency-room-panel" role="status">
          <div className="panel-head compact">
            <h2>Emergency room</h2>
          </div>
          <div className="panel-body">
            <p className="muted-line">
              Emergency self-assignment is unavailable because the live API does not expose an on-duty roster.
              Request a consultation below instead.
            </p>
          </div>
        </section>
      )}

      <div className="consultation-lobby-grid">
        <section className="panel">
          {canCreate ? (
            <>
              <div className="panel-head compact">
                <h2>Request consultation</h2>
              </div>
              <form
                className="panel-body create-consultation-panel request-consultation-form"
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (!hasReason || !studyId) return;
                  setBusy(true);
                  try {
                    const created = (await createConsultation({
                      study_id: studyId,
                      trigger_reason: triggerReason.trim(),
                    })) as Consultationession | null;
                    if (!created) throw new Error("API offline");
                    notify?.(`${created.id} created. Waiting for the Head of Department to assign a Chairman.`);
                    setNote("");
                    await refresh();
                  } catch (err) {
                    notify?.(err instanceof Error ? err.message : "Create failed");
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <label>
                  Study
                  <select
                    value={studyId}
                    onChange={(event) => setStudyId(event.target.value)}
                    required
                    disabled={!studies.length || busy}
                    title={selectedStudyLabel}
                  >
                    {!studies.length && <option value="">No studies available</option>}
                    {studies.map((study) => {
                      const label = studyLabel(study);
                      return (
                        <option key={study.id} value={study.id} title={label}>
                          {label}
                        </option>
                      );
                    })}
                  </select>
                </label>
                {studiesError && (
                  <p className="muted-line" role="alert">
                    Could not load studies: {studiesError}
                    <button
                      type="button"
                      className="secondary-button small"
                      onClick={() => setStudyReload((value) => value + 1)}
                    >
                      Retry
                    </button>
                  </p>
                )}
                <label>
                  Urgency
                  <select value={urgency} onChange={(event) => setUrgency(event.target.value)}>
                    <option>Critical</option>
                    <option>Priority</option>
                    <option>Routine</option>
                  </select>
                </label>
                <fieldset>
                  <legend>Common reasons</legend>
                  <ul className="reason-chips">
                    {QUICK_REASONS.map((item) => (
                      <li key={item}>
                        <label>
                          <input
                            type="checkbox"
                            checked={reasons.includes(item)}
                            onChange={(event) => {
                              setReasons((current) =>
                                event.target.checked
                                  ? [...current, item]
                                  : current.filter((reason) => reason !== item),
                              );
                            }}
                          />
                          <span>{item}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </fieldset>
                <label>
                  Additional note
                  <textarea
                    rows={3}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Optional clinical context for the panel…"
                  />
                </label>
                <button type="submit" className="primary-button" disabled={busy || !hasReason || !studyId}>
                  {busy ? "Sending…" : "Create consultation room"}
                </button>
                {!hasReason && (
                  <p className="muted-line">Pick a common reason or add a note to enable the request.</p>
                )}
              </form>
            </>
          ) : (
            <>
              <div className="panel-head compact">
                <h2>Clinician availability</h2>
              </div>
              <p className="panel-body muted-line">
                Shift schedules are not exposed by the connected database API.
              </p>
            </>
          )}
        </section>

        <section className="panel">
          <div className="panel-head compact">
            <div className="session-heading">
              <h2>Consultation sessions</h2>
              <span className="count-badge" aria-label={loading ? "Loading sessions" : `${visible.length} sessions`}>
                {loading ? "…" : visible.length}
              </span>
            </div>
          </div>
          <div className="panel-body">
            {currentUserError && <p className="muted-line" role="alert">{currentUserError}</p>}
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
            <div className="session-filters" role="tablist" aria-label="Filter sessions">
              {(
                [
                  ["all", "All"],
                  ["needs", "Needs HoD assignment"],
                  ["live", "Live / waiting"],
                  ["closed", "Finalized"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={filter === id ? "active" : ""}
                  onClick={() => setFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <ul className="consultation-session-list">
              {visible.map((session) => (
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
                  busy={busy}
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
                    if (!chairmanId) return;
                    setBusy(true);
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
                      setBusy(false);
                    }
                  }}
                  onOpen={() => void openSession(session)}
                />
              ))}
              {!loading && !sessionsError && visible.length === 0 && (
                <li className="empty-row">
                  {sessions.length ? "No sessions in this filter." : "No consultation sessions in the database."}
                </li>
              )}
            </ul>
          </div>
        </section>
      </div>
    </div>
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

  let actionLabel = "Enter waiting room";
  let actionClass = "secondary-button";
  let action: (() => void) | null = onOpen;
  let pendingAssignment = false;
  if (closed) {
    actionLabel = "View consensus report";
  } else if (needsChair && canAssign) {
    actionLabel = "Assign chair and invite";
    actionClass = "primary-button";
    action = onAssign;
  } else if (needsChair) {
    pendingAssignment = true;
    action = null;
  } else if (live && isChair) {
    actionLabel = "Join Zoom room";
    actionClass = "primary-button";
  } else if (!live && isChair) {
    actionLabel = "Start as chair";
    actionClass = "primary-button";
  } else if (isMember || role === "hod") {
    actionLabel = live ? "Join Zoom room" : "Enter waiting room";
    actionClass = live ? "primary-button" : "secondary-button";
  } else {
    actionLabel = "Not invited";
    action = null;
  }

  return (
    <li className="consultation-card">
      <div className="consultation-card-head">
        <strong>{session.id}</strong>
        <SessionBadge status={session.status} inRoom={inRoom} />
      </div>
      <p>
        {session.study_id} — {displayTriggerReason(session.trigger_reason).replace(/ · /g, " — ")}
      </p>
      <p className="chair-line">
        {chair ? `Chair: ${chair.display_name}` : "Chair: Unassigned"}
      </p>
      <div className="panel-avatars" aria-label="Invited doctors">
        {session.members.map((member) => (
          <span key={member.user_id} className="duty-avatar" title={member.display_name}>
            <span className="avatar">{member.initials}</span>
          </span>
        ))}
        <small>{session.members.length} invited</small>
      </div>
      <div className="consultation-card-actions">
        {pendingAssignment ? (
          <span className="assignment-status">Pending HoD assignment</span>
        ) : (
          <button type="button" className={actionClass} disabled={!action} onClick={() => action?.()}>
            {actionLabel}
          </button>
        )}
      </div>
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
                  {doctor.display_name} · {doctor.employee_id}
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
  if (status === "PENDING_ASSIGNMENT") return <span className="progress-pill waiting">Needs chairman</span>;
  if (status === "LIVE") {
    return (
      <span className="live-label">
        <i />
        Zoom live, {inRoom} in room
      </span>
    );
  }
  if (isClosed(status)) return <span className="session-badge finalized">Finalized</span>;
  if (status === "AWAITING_CONCLUSION") return <span className="progress-pill waiting">Awaiting sign-off</span>;
  return <span className="progress-pill in_progress">Waiting</span>;
}

type RequestDialogProps = {
  studyId: string;
  defaultUrgency?: "Critical" | "Priority" | "Routine";
  onClose: () => void;
  notify?: (message: string) => void;
};

/** Radiologist request from inside the Mask Studio. Same API call as the lobby form. */
export function RequestConsultationDialog({
  studyId,
  defaultUrgency = "Priority",
  onClose,
  notify,
}: RequestDialogProps) {
  const [urgency, setUrgency] = useState<string>(defaultUrgency);
  const [reasons, setReasons] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const hasReason = reasons.length > 0 || note.trim().length > 0;

  return (
    <div className="modal-wrap">
      <div
        className="modal consultation-request-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-consultation-title"
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
        }}
      >
        <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
          ×
        </button>
        <span className="section-kicker">Consultation</span>
        <h2 id="request-consultation-title">Request a consultation for {studyId}</h2>
        <p>The head of department assigns the chair and panel.</p>
        <form
          className="create-consultation-panel"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!hasReason) return;
            setBusy(true);
            try {
              const created = (await createConsultation({
                study_id: studyId,
                trigger_reason: [urgency, ...reasons, note.trim()].filter(Boolean).join(". "),
              })) as Consultationession | null;
              if (!created) throw new Error("API offline");
              notify?.(`${created.id} requested. Waiting for the Head of Department to assign a Chairman.`);
              onClose();
            } catch (err) {
              notify?.(err instanceof Error ? err.message : "Request failed");
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Urgency
            <select value={urgency} onChange={(event) => setUrgency(event.target.value)}>
              <option>Critical</option>
              <option>Priority</option>
              <option>Routine</option>
            </select>
          </label>
          <fieldset>
            <legend>Common reasons</legend>
            <ul className="reason-chips">
              {QUICK_REASONS.map((item) => (
                <li key={item}>
                  <label>
                    <input
                      type="checkbox"
                      checked={reasons.includes(item)}
                      onChange={(event) =>
                        setReasons((current) =>
                          event.target.checked ? [...current, item] : current.filter((reason) => reason !== item),
                        )
                      }
                    />
                    <span>{item}</span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
          <ClinicalComposer
            label="Additional note"
            value={note}
            onChange={setNote}
            notify={notify ?? (() => undefined)}
            draftKey={`${studyId}:consultation-request`}
            syncStudyNote={false}
            placeholder="Optional clinical context for the panel…"
          />
          <button type="submit" className="primary-button full" disabled={busy || !hasReason}>
            {busy ? "Sending…" : "Send request"}
          </button>
          {!hasReason && <p className="muted-line">Pick a common reason or add a note to enable the request.</p>}
        </form>
      </div>
    </div>
  );
}
