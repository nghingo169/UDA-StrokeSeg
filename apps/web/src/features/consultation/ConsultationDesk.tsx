import { ErrorState, Toast, DetailPanel, Stepper } from "../shared/ClinicalFeedback";
import { DataTable, TabChips } from "../shared/ClinicalList";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Icon } from "../shared/WorkspacePrimitives";
import { RequestDrawer } from "./RequestConsultationDialog";
import { useEntrance } from "./useEntrance";
import type { ApiStudyRecord } from "../../hooks/useStudies";
import type { DirectoryUser, SessionProfile } from "../../types/account.types";
import {
  CLOSED_CONSULTATION_STATUSES,
  sameClinician,
  displayTriggerReason,
  type ClinicalRole,
  type Consultationession as Session,
  type LiveKitJoinPayload,
} from "../../types/consultation.types";
import {
  assignConsultation,
  enterConsultationLobby,
  prepareRoom,
  listDirectoryUsers,
} from "../../services/workspaceApi";
import "./consultation-desk.css";
import { Facts, Invite, panelRole, Dialog, stamp } from "./ConsultationPanel";
import { InvitationActions } from "./InvitationActions";
import { InvitationsTable } from "./InvitationsTable";
import { NotificationBell, type Notice as BellItem } from "./NotificationBell";

type Props = {
  initialId?: string;
  sessions: Session[];
  loading: boolean;
  error: string;
  retry: () => void;
  studies: ApiStudyRecord[];
  studiesLoading: boolean;
  studiesError: boolean;
  retryStudies: () => void;
  profile: SessionProfile | null;
  role?: ClinicalRole;
  openStudy: (id: string) => void;
  openRoom: (id: string, media?: LiveKitJoinPayload | null) => void;
  created: (s: Session) => void;
  updated?: (s: Session) => void;
  notify: (message: string) => void;
};

const statuses = {
  LIVE: "Live",
  PENDING_ASSIGNMENT: "Waiting for chair",
  FINALIZED: "Finalized",
  COMPLETED: "Finalized",
  CANCELLED: "Cancelled",
  ENDED_WITHOUT_CONSENSUS: "No consensus",
  ASSIGNED: "Assigned",
  WAITING: "Assigned",
  SCHEDULED: "Assigned",
  AWAITING_CONCLUSION: "Awaiting conclusion",
  DRAFT: "Draft",
};

const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
const date = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" });
const closed = (s: Session) => CLOSED_CONSULTATION_STATUSES.includes(s.status);

function urgencyLabel(value?: string | null) {
  switch (value?.trim().toLowerCase()) {
    case "critical":
    case "emergency":
      return "Emergency";
    case "priority":
    case "urgent":
      return "Urgent";
    case "routine":
      return "Routine";
  }
}

function details(s: Session, study?: ApiStudyRecord) {
  const raw = s.started_at || s.scheduled_at || s.created_at;
  const when = raw && Number.isFinite(Date.parse(raw)) ? new Date(raw) : null;
  const label = s.started_at ? "Started" : s.scheduled_at ? "Scheduled" : "Requested";
  const chair =
    s.status === "PENDING_ASSIGNMENT"
      ? undefined
      : s.members.find((m) => m.role_in_session === "Chair");
  const match = s.trigger_reason?.match(/^(Critical|Priority|Routine|Urgent|Emergency)\.\s*/);
  const urgency =
    urgencyLabel(match?.[1]) ??
    urgencyLabel(s.study_priority) ??
    urgencyLabel(study?.priority) ??
    urgencyLabel(study?.status);
  const reason = s.trigger_reason?.slice(match?.[0].length || 0).trim();
  return {
    when,
    label,
    chair,
    urgency,
    reason: reason && reason.toLowerCase() !== "xxss" ? displayTriggerReason(reason) : null,
    status: statuses[s.status],
  };
}

function Chip({ value }: { value: string }) {
  return (
    <span className="desk-chip" data-value={value}>
      {value}
    </span>
  );
}

function Rows({ rows }: { rows: [string, string | null | undefined][] }) {
  return (
    <dl className="desk-facts">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

function Notice({ children }: { children: string }) {
  const ref = useEntrance<HTMLParagraphElement>(children, true);
  return (
    <Toast className="desk-notice" ref={ref}>{children}</Toast>
  );
}

function Detail({
  s,
  props,
  canAssign,
  doctors,
  directoryLoading,
  directoryError,
  retryDirectory,
}: {
  s: Session;
  props: Props;
  canAssign: boolean;
  doctors: DirectoryUser[];
  directoryLoading: boolean;
  directoryError: string;
  retryDirectory: () => void;
}) {
  const ref = useEntrance<HTMLElement>(true, true);
  const study = props.studies.find((item) => item.id === s.study_id);
  const { chair, reason, urgency, status, when, label } = details(s, study);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [chairmanId, setChairmanId] = useState("");
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [assignBusy, setAssignBusy] = useState(false);
  const [assignError, setAssignError] = useState("");
  const failureRef = useEntrance<HTMLDivElement>(failed, true);
  const live = s.status === "LIVE",
    pending = s.status === "PENDING_ASSIGNMENT",
    signing = s.status === "AWAITING_CONCLUSION";
  const actor = {
    id: props.profile?.id || "",
    username: props.profile?.username || "",
    employeeId: props.profile?.employee_id || "",
  };
  const member = !!props.profile && s.members.some((m) => sameClinician(actor, m));
  const [invite, setInvite] = useState(false);
  const isChair = member && sameClinician(actor, chair);
  const action = closed(s)
    ? "View minutes"
    : live
      ? "Join consultation"
      : pending
        ? "View request"
        : isChair
          ? signing
            ? "Finalize consensus"
            : "Start meeting"
          : "View details";
  const step = status === "Finalized" || signing ? 3 : live ? 2 : chair ? 1 : 0;

  const requester = s.members.find((m) => m.role_in_session === "Requester");

  async function confirmAssign(e: FormEvent) {
    e.preventDefault();
    if (!chairmanId || assignBusy) return;
    setAssignBusy(true);
    setAssignError("");
    try {
      const updated = (await assignConsultation(s.id, {
        chairman_user_id: chairmanId,
        participant_user_ids: participantIds.filter((id) => id !== chairmanId),
      })) as Session | null;
      if (!updated) throw new Error("API offline");
      props.notify(`Chair and initial participants assigned for ${updated.id}.`);
      setAssigning(false);
      (props.updated ?? props.created)(updated);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Assignment failed";
      setAssignError(msg);
      props.notify(msg);
    } finally {
      setAssignBusy(false);
    }
  }

  async function open() {
    if (busy) return;
    setBusy(true);
    try {
      const lobby = !live && !closed(s) && !pending && !signing
        ? await enterConsultationLobby(s.id) : undefined;
      if (ref.current) {
        prepareRoom(s.id, lobby);
        props.openRoom(s.id);
      }
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <DetailPanel className="desk-panel" ref={ref} label="Consultation details">
      <div className="desk-stack">
        <Chip value={status} />
        <span>Study number</span>
        <h2>{s.study_id}</h2>
      </div>
      <div className="desk-actions">
        {canAssign && pending && (
          <button
            type="button"
            className="desk-primary"
            onClick={() => {
              setAssigning(true);
              setAssignError("");
              setChairmanId("");
              setParticipantIds([]);
            }}
          >
            Assign chair &amp; participants
          </button>
        )}
        {member && (
          <button
            className={canAssign && pending ? undefined : "desk-primary"}
            disabled={busy}
            aria-disabled={busy}
            onClick={open}
          >
            {busy ? "Opening…" : action}
          </button>
        )}
        {isChair && !pending && !closed(s) && !signing && (
          <button onClick={() => setInvite(true)}>Invite clinician</button>
        )}
        {invite && isChair && !closed(s) && !signing && (
          <Invite
            s={s}
            close={() => setInvite(false)}
            update={(updated) => (props.updated ?? props.created)(updated)}
          />
        )}
        {failed && (
          <div ref={failureRef} role="alert">
            {live
              ? "Couldn't join. Check your connection and try again."
              : "Couldn't open the consultation. Try again."}{" "}
            <button aria-disabled={busy} onClick={open}>
              Retry
            </button>
          </div>
        )}
        <button disabled={!study} onClick={() => props.openStudy(s.study_id)}>
          Open MRI study
        </button>
        {!study && (
          <p>
            {props.studiesLoading
              ? "Loading studies…"
              : "This study is unavailable in your worklist and reports."}
            {props.studiesError && <button onClick={props.retryStudies}>Retry</button>}
          </p>
        )}
      </div>
      {canAssign && pending && assigning && (
        <div className="desk-modal-host">
          <Dialog title="Assign chair and initial participants" close={() => setAssigning(false)}>
            <form className="desk-sketch-form desk-assign" onSubmit={confirmAssign}>
              <button
                type="button"
                className="desk-close"
                aria-label="Close"
                disabled={assignBusy}
                onClick={() => setAssigning(false)}
              >
                <Icon name="x" size={16} />
              </button>
              <section className="desk-box">
                <h3>
                  {[s.id, s.study_id, s.case_summary?.patient || study?.patient]
                    .filter(Boolean)
                    .join(" · ")}
                </h3>
                <Rows
                  rows={[
                    ["Requested by", requester?.display_name],
                    ["Reason", reason],
                    ["Issues to discuss", s.issues],
                    ["Form · method", [s.consultation_form, s.meeting_method].filter(Boolean).join(" · ")],
                    ["Scheduled", s.scheduled_at ? stamp(s.scheduled_at) : null],
                    ["Urgency", urgency],
                  ]}
                />
              </section>

              {directoryLoading ? (
                <p className="desk-notice" role="status">Loading clinicians…</p>
              ) : directoryError ? (
                <p role="alert">
                  {directoryError}{" "}
                  <button type="button" onClick={retryDirectory}>Retry</button>
                </p>
              ) : !doctors.length ? (
                <p className="desk-notice" role="status">No clinicians available for assignment.</p>
              ) : (
                <>
                  <label className="desk-field">
                    Chair
                    <select
                      value={chairmanId}
                      onChange={(e) => setChairmanId(e.target.value)}
                      required
                      disabled={assignBusy}
                    >
                      <option value="">Select the chair</option>
                      {doctors.map((doctor) => (
                        <option key={doctor.id} value={doctor.id}>
                          {[
                            doctor.display_name,
                            (doctor as DirectoryUser & { department?: string | null }).department ||
                              doctor.employee_id,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="desk-field">
                    <span>Initial participants</span>
                    <div className="desk-people">
                      {requester && requester.user_id !== chairmanId && (
                        <span className="desk-person">{requester.display_name} · requester</span>
                      )}
                      {doctors
                        .filter(
                          (d) => participantIds.includes(d.id) && d.id !== chairmanId && d.id !== s.requested_by_id,
                        )
                        .map((d) => (
                          <span className="desk-person" key={d.id}>
                            {d.display_name}
                            <button
                              type="button"
                              aria-label={`Remove ${d.display_name}`}
                              disabled={assignBusy}
                              onClick={() => setParticipantIds((ids) => ids.filter((id) => id !== d.id))}
                            >
                              <Icon name="x" size={14} />
                            </button>
                          </span>
                        ))}
                      <select
                        aria-label="Add participant"
                        value=""
                        disabled={assignBusy}
                        onChange={(e) => {
                          const id = e.target.value;
                          setParticipantIds((ids) => [...ids, id]);
                        }}
                      >
                        <option value="" disabled>+ Add</option>
                        {doctors
                          .filter(
                            (d) => !participantIds.includes(d.id) && d.id !== chairmanId && d.id !== s.requested_by_id,
                          )
                          .map((d) => (
                            <option key={d.id} value={d.id}>{d.display_name}</option>
                          ))}
                      </select>
                    </div>
                  </div>
                  <p>The requester is not the chair by default. After confirmation the session moves to Assigned.</p>
                </>
              )}
              {assignError && <p role="alert">{assignError}</p>}
              <div className="desk-assign-actions">
                <button type="button" disabled={assignBusy} onClick={() => setAssigning(false)}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className="desk-primary"
                  disabled={assignBusy || !chairmanId || directoryLoading || !!directoryError}
                >
                  {assignBusy ? "Assigning…" : "Confirm assignment"}
                </button>
              </div>
            </form>
          </Dialog>
        </div>
      )}
      <dl>
        {urgency && (
          <>
            <dt>Urgency</dt>
            <dd>
              <Chip value={urgency} />
            </dd>
          </>
        )}
        {reason && (
          <>
            <dt>Reason</dt>
            <dd>{reason}</dd>
          </>
        )}
        {when && (
          <>
            <dt>{label}</dt>
            <dd>{time.format(when)}, {date.format(when)}</dd>
          </>
        )}
        <dt>Chair</dt>
        <dd>{chair?.display_name || "No chair assigned"}</dd>
      </dl>
      <section>
        <h3>Session progress</h3>
        <Stepper steps={["Requested", "Chair assigned", "Live", "Consensus"].map(
            (name, i) => {
              const current = i === step && !closed(s);
              const done = status === "Finalized" || (closed(s)
                ? [true, !!chair, !!s.started_at, false][i]
                : i < step);
              return { name, current, done };
            })}/>
      </section>
      <section>
        <h3>Case and session details</h3>
        <Facts s={s} study={study} />
      </section>
      {!!s.members.length && (
        <section>
          <h3>Participants</h3>
          <ul>
            {s.members
              .filter((m) => !pending || m.role_in_session !== "Chair")
              .map((m) => (
                <li key={m.user_id}>
                  {m.initials && <span className="desk-avatar">{m.initials}</span>}
                  {m.display_name}
                  <small>{panelRole(s, m)}</small>
                </li>
              ))}
          </ul>
        </section>
      )}
    </DetailPanel>
  );
}

export function ConsultationDesk(props: Props) {
  const { loading, error, retry } = props;
  const { actor, sessions, invitations, pending, declines, counts } = useMemo(() => {
    const actor = props.profile && { ...props.profile, employeeId: props.profile.employee_id };
    const sessions = props.sessions.filter(
      (s) =>
        !s.invitation_status &&
        !s.accepted_invitation &&
        (props.role === "hod" ||
          (props.role !== "it" &&
            actor &&
            (s.requested_by_id === actor.id || s.members.some((m) => sameClinician(actor, m))))),
    );
    const invitations =
      props.role === "it"
        ? []
        : props.sessions.filter((s) => s.invitation_status || s.accepted_invitation);
    const pending = invitations.filter((s) => s.invitation_status === "pending");
    const declines = sessions.flatMap((s) => (s.declines || []).map((name) => ({ id: s.id, name })));
    const counts = new Map<string, number>();
    for (const session of sessions) {
      const label = statuses[session.status];
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    return { actor, sessions, invitations, pending, declines, counts };
  }, [props.profile, props.sessions, props.role]);
  const [invitation, choose] = useState(
    invitations.find(
      (s) => s.id === props.initialId && (s.invitation_status || s.accepted_invitation),
    )?.id ?? "",
  );
  const [response, setResponse] = useState<Session | null>(null);
  const listed = invitations.find((s) => s.id === invitation);
  const current =
    listed?.invitation_status === "pending" && response?.id === invitation ? response : listed;
  const invitationChair = current?.members.find((m) => m.role_in_session === "Chair");
  const closeInvitation = () => {
    choose("");
    setResponse(null);
  };
  const [highlighted, highlight] = useState(props.initialId || "");
  const role = props.role ?? "radiologist";
  const canRequest = role !== "it";
  const canAssign = role === "hod";
  const [filter, setFilter] = useState(
      invitations.some(
        (s) => s.id === props.initialId && (s.invitation_status || s.accepted_invitation),
      )
        ? "Invitations"
        : "All",
    ),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState(props.initialId || ""),
    [drawer, setDrawer] = useState(false),
    [notice, setNotice] = useState("");
  const [doctors, setDoctors] = useState<DirectoryUser[]>([]);
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [directoryError, setDirectoryError] = useState("");
  const [directoryAttempt, retryDirectory] = useState(0);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!canAssign) return;
    let active = true;
    setDirectoryLoading(true);
    setDirectoryError("");
    void listDirectoryUsers()
      .then((rows) => {
        const clinicians = (rows || []).filter((user) =>
          /radiolog|physician|^hod$/i.test(user.role ?? ""),
        );
        if (active) setDoctors(clinicians);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setDoctors([]);
        setDirectoryError(
          cause instanceof Error ? cause.message : "Could not load the hospital directory.",
        );
      })
      .finally(() => {
        if (active) setDirectoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canAssign, directoryAttempt]);

  const intro = canAssign
    ? "Assign chairs and participants, monitor sessions, and review consensus."
    : role === "physician"
      ? "Join assigned stroke consultations, review cases, and inspect consensus."
      : "Coordinate multidisciplinary stroke reviews, join live sessions, and inspect case consensus.";
  const studiesById = useMemo(() => new Map(props.studies.map((study) => [study.id, study])), [props.studies]);
  const tabs = [
    "All",
    ...(canRequest ? ["Invitations"] : []),
    "Waiting for chair",
    "Assigned",
    "Live",
    "Awaiting conclusion",
    "Finalized",
  ];
  const rows = useMemo(() => {
    const search = query.trim().toLowerCase();
    const groups: Session[][] = [[], [], [], []];
    for (const s of sessions) {
      if (filter !== "All" && statuses[s.status] !== filter) continue;
      if (search && ![s.id, s.study_id, studiesById.get(s.study_id)?.patient, s.case_summary?.patient]
        .some(id => String(id ?? "").toLowerCase().includes(search))) continue;
      const rank = s.status === "LIVE" ? 0 : s.status === "PENDING_ASSIGNMENT" ? 1 : closed(s) ? 3 : 2;
      groups[rank].push(s);
    }
    return groups.flat();
  }, [sessions, filter, query, studiesById]);
  const active = rows.find((s) => s.id === selected) ?? rows[0];
  const list = useEntrance<HTMLDivElement>(!loading && !error, true);
  const reset = () => {
    setQuery("");
    setFilter("All");
  };
  const inviterOf = (s: Session) =>
    s.inviter || s.members.find((m) => m.role_in_session === "Chair")?.display_name;
  const bellItems: BellItem[] = [
    ...pending.map((s) => ({
      id: `invite-${s.id}`,
      title: `${inviterOf(s) || "The chair"} invited you`,
      sessionId: s.id,
      onView: () => {
        setFilter("Invitations");
        setQuery("");
        highlight(s.id);
      },
    })),
    ...declines.map(({ id, name }, i) => ({
      id: `decline-${id}-${i}`,
      title: `${name} declined`,
      sessionId: id,
      onView: () => {
        reset();
        setSelected(id);
      },
    })),
    ...(canAssign ? sessions.filter((s) => s.status === "PENDING_ASSIGNMENT") : []).map((s) => ({
      id: `chair-${s.id}`,
      title: "Consultation waiting for a chair",
      sessionId: s.id,
      time: s.created_at ? stamp(s.created_at) : undefined,
      onView: () => {
        reset();
        setSelected(s.id);
      },
    })),
  ];
  async function joinInvited(s: Session) {
    try {
      const lobby = s.status !== "LIVE" ? await enterConsultationLobby(s.id) : undefined;
      prepareRoom(s.id, lobby);
      props.openRoom(s.id);
    } catch {
      setNotice("Couldn't open the consultation. Try again.");
    }
  }
  const request = (
    <>
      <Icon name="plus" size={16} />
      Request consultation
    </>
  );

  return (
    <div className="consult-desk">
      <header data-ui-region="header" className="desk-head">
        <div className="desk-heading">
          <h1>Consultation</h1>
          <p>{intro}</p>
        </div>
        {canRequest && (
          <div className="desk-head-actions">
            <NotificationBell items={bellItems} />
            <button
              ref={trigger}
              onClick={() => {
                setNotice("");
                setDrawer(true);
              }}
            >
              {request}
            </button>
          </div>
        )}
      </header>
      {current && (
        <div className="desk-modal-host">
          <Dialog title="Consultation invitation" close={closeInvitation}>
            <div className="desk-sketch">
              <p>
                {current.inviter || invitationChair?.display_name || "The chair"} has invited you to join a
                consultation.
              </p>
              <div className="desk-box" role="status">
                <Rows
                  rows={[
                    ["Consultation ID", current.id],
                    ["Chair", invitationChair?.display_name || current.inviter],
                    ["Department", current.department || invitationChair?.department],
                    ["Form", current.consultation_form],
                    ["Method", current.meeting_method],
                    ["Scheduled time", stamp(current.scheduled_at)],
                    [
                      "Invitation status",
                      current.invitation_status
                        ? current.invitation_status[0].toUpperCase() + current.invitation_status.slice(1)
                        : "Accepted",
                    ],
                  ]}
                />
              </div>
              {current.invitation_status === "pending" && (
                <p>MRI images, members and discussion open after you accept.</p>
              )}
              <div className="desk-assign-actions">
                {current.invitation_status !== "pending" && (
                  <button type="button" onClick={closeInvitation}>Close</button>
                )}
                {current.invitation_status ? (
                  <InvitationActions
                    session={current}
                    refresh={(result) => {
                      setResponse(result);
                      (props.updated ?? props.created)(result);
                      if (!result.invitation_status) setSelected(result.id);
                      setFilter("Invitations");
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    className="desk-primary"
                    onClick={() => {
                      closeInvitation();
                      reset();
                      setSelected(current.id);
                      if (current.status === "LIVE") props.openRoom(current.id);
                    }}
                  >
                    {current.status === "LIVE" ? "Join meeting" : "View session"}
                  </button>
                )}
              </div>
            </div>
          </Dialog>
        </div>
      )}
      {notice && <Notice>{notice}</Notice>}
      <div data-ui-region="toolbar" className="desk-tools">
        <TabChips
          className="desk-tabs"
          label="Filter sessions"
          selected={filter}
          tabs={tabs.map((label) => ({
            label,
            count:
              loading || error
                ? undefined
                : label === "Invitations"
                  ? pending.length
                  : label === "All"
                    ? sessions.length
                    : counts.get(label) ?? 0,
          }))}
          onChange={(tab) => {
            setFilter(tab);
            setQuery("");
            setNotice("");
          }}
        />
        {filter !== "Invitations" && (
          <div className="desk-search">
            <Icon name="search" size={18} />
            <label>
              <input
                type="search"
                aria-label="Search by consultation ID, study ID or patient"
                placeholder="Search ID or patient"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setNotice("");
                }}
              />
            </label>
          </div>
        )}
      </div>
      <div data-ui-region="session-grid" className="desk-grid" data-list-only={!!error || (!active && !loading)}>
        <div className="desk-left">
          <div className="desk-list" ref={list} aria-busy={loading}>
            {loading ? (
              <div role="status" aria-label="Loading consultations">
                <div className="desk-placeholder" />
                <div className="desk-placeholder" />
                <div className="desk-placeholder" />
              </div>
            ) : error ? (
              <ErrorState message={error} retry={()=>{trigger.current?.focus();retry()}}/>
            ) : filter === "Invitations" ? (
              <InvitationsTable
                rows={invitations.map((s) => ({
                  session: s,
                  status: s.invitation_status ?? "accepted",
                  invitedBy: inviterOf(s) || "—",
                  caseLabel: [s.study_id, s.case_summary?.patient || studiesById.get(s.study_id)?.patient]
                    .filter(Boolean)
                    .join(" · "),
                }))}
                highlightedId={highlighted}
                refresh={(result) => (props.updated ?? props.created)(result)}
                join={joinInvited}
                open={(s) => choose(s.id)}
              />
            ) : !sessions.length ? (
              <div className="desk-empty-state">
                No consultations yet
                {canRequest && (
                  <button className="desk-primary" type="button" onClick={() => setDrawer(true)}>
                    {request}
                  </button>
                )}
              </div>
            ) : !rows.length ? (
              <div className="desk-empty-state" role="status">
                {query
                  ? "No matching consultations"
                  : filter === "Live"
                    ? "No live consultations"
                    : filter === "Waiting for chair"
                      ? "No consultations waiting for chair"
                      : "No consultations in this state"}
                <button
                  type="button"
                  onClick={() => {
                    trigger.current?.focus();
                    reset();
                  }}
                >
                  Show all
                </button>
              </div>
            ) : (
              <DataTable
                label="Consultation sessions"
                rows={rows}
                selected={active?.id}
                onSelect={(s) => {
                  setSelected(s.id);
                  setNotice("");
                  if (window.matchMedia("(max-width:1000px)").matches)
                    requestAnimationFrame(() =>
                      list.current
                        ?.closest(".desk-grid")
                        ?.querySelector(".desk-panel")
                        ?.scrollIntoView({ block: "start" }),
                    );
                }}
                columns={[{
                  title: "Consultation",
                  render: (s) => {
                    const { when, label, urgency, reason, chair, status } = details(s, studiesById.get(s.study_id));
                    return (
                      <>
                        <span className="desk-when">
                          {label}
                          <strong>{when ? time.format(when) : "—"}</strong>
                          {when && date.format(when)}
                        </span>
                        <span className="desk-info">
                          <span>
                            <strong>{s.id}</strong>
                            {urgency && <Chip value={urgency} />}
                          </span>
                          <span>{reason || s.issues || s.study_id}</span>
                          <span>
                            {chair?.initials && <b aria-hidden="true">{chair.initials}</b>}
                            Chair: {chair?.display_name || "Unassigned"}
                            {chair && actor && sameClinician(actor, chair) && " (you)"}
                          </span>
                        </span>
                        <span className="desk-status">
                          <Chip value={status} />
                          <Icon name="chevron" size={18} />
                        </span>
                      </>
                    );
                  },
                }]}
              />
            )}
          </div>
        </div>
        {(loading || (!error && active)) && (
          <div className="desk-detail-column">
            {loading ? (
              <div className="desk-panel desk-placeholder" />
            ) : active && (
              <Detail
                key={active.id}
                s={active}
                props={props}
                canAssign={canAssign}
                doctors={doctors.filter(
                  (d) =>
                    d.role !== "physician" ||
                    d.id === active.requested_by_id ||
                    !!studiesById.get(active.study_id)?.signed ||
                    !!studiesById.get(active.study_id)?.report_version,
                )}
                directoryLoading={directoryLoading}
                directoryError={directoryError}
                retryDirectory={() => retryDirectory((i) => i + 1)}
              />
            )}
          </div>
        )}
      </div>
      {canRequest && drawer && (
        <RequestDrawer
          props={props}
          close={() => setDrawer(false)}
          created={(s) => {
            props.created(s);
            reset();
            setSelected(s.id);
            setDrawer(false);
            setNotice(
              s.reopened
                ? "Existing consultation opened"
                : s.status === "ASSIGNED"
                  ? "Emergency consultation assigned."
                  : "Consultation requested. Awaiting chair assignment.",
            );
            trigger.current?.focus();
          }}
        />
      )}
    </div>
  );
}