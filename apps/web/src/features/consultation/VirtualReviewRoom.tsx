import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type {
  AgreementWithAI,
  Consultationession,
  ConsultationViewport,
  DiscussionMessage,
  ZoomJoinPayload,
} from "../../types/consultation.types";
import {
  CLOSED_CONSULTATION_STATUSES,
  ConsultationStatusLabel,
  formatMeetingNumber,
  sameClinician,
} from "../../types/consultation.types";
import {
  endConsultation,
  fetchCurrentUser,
  getConsultation,
  joinConsultation,
  leaveConsultation,
  postConsultationNote,
  saveConsultationAgreement,
  startConsultation,
  submitConsultationConclusion,
} from "../../services/workspaceApi";
import { connectConsultationRoom } from "../../services/websocketService";
import {
  CollaborativeCanvas,
  type CollaborativeCanvasHandle,
} from "./CollaborativeCanvas";
import { MemberPollPanel } from "./MemberPollPanel";
import { ConsensusFinalizeModal } from "./ConsensusFinalizeModal";
import { ZoomVideoStrip } from "./ZoomVideoStrip";

type Role = "radiologist" | "physician" | "hod" | "it";

type Props = {
  sessionId: string;
  role: Role;
  onBack: () => void;
  notify: (message: string) => void;
};

type CursorPeer = {
  actor: string;
  display_name: string;
  initials: string;
  x: number;
  y: number;
};

export function VirtualReviewRoom({ sessionId, role, onBack, notify }: Props) {
  const [session, setSession] = useState<Consultationession | null>(null);
  const [zoom, setZoom] = useState<ZoomJoinPayload | null>(null);
  const [agreement, setAgreement] = useState<AgreementWithAI | "">("");
  const [agreementNote, setAgreementNote] = useState("");
  const [consensusNotes, setConsensusNotes] = useState("");
  const [finalizeOpen, setFinalizeOpen] = useState(false);
  const [voteBusy, setVoteBusy] = useState(false);
  const [cursors, setCursors] = useState<Record<string, CursorPeer>>({});
  const [viewport, setViewport] = useState<ConsultationViewport>({
    slice: 0,
    zoom: 1,
    pan_x: 0,
    pan_y: 0,
  });
  const [followChair, setFollowChair] = useState(true);
  const [noteDraft, setNoteDraft] = useState("");
  const [noteBusy, setNoteBusy] = useState(false);
  const [rail, setRail] = useState<"discussion" | "notes" | "vote">("discussion");
  const [currentUser, setCurrentUser] = useState<Record<string, unknown> | null>(null);
  const [currentUserError, setCurrentUserError] = useState("");
  const consensusNotesDirtyRef = useRef(false);

  const wsRef = useRef<ReturnType<typeof connectConsultationRoom> | null>(null);
  const canvasRef = useRef<CollaborativeCanvasHandle | null>(null);
  const followChairRef = useRef(true);
  followChairRef.current = followChair;
  const actor = {
    id: String(currentUser?.id || currentUser?.user_id || ""),
    username: String(currentUser?.username || ""),
    employeeId: String(currentUser?.employee_id || currentUser?.employeeId || ""),
  };
  const amChairForSession = Boolean(
    session &&
      (session.lead_chair_id === actor.id ||
        session.members.some(
          (member) => member.role_in_session === "Chair" && sameClinician(actor, member),
        )),
  );

  const readOnly = !session || CLOSED_CONSULTATION_STATUSES.includes(session.status);
  const awaitingConclusion = session?.status === "AWAITING_CONCLUSION";
  const pendingAssignment = session?.status === "PENDING_ASSIGNMENT";
  const inRoom = session?.status === "LIVE";

  const initialMaskOverrides = useMemo(() => {
    const raw = (session as (Consultationession & { mask_overrides?: Record<string, 0 | 1> }) | null)
      ?.mask_overrides;
    if (!raw || typeof raw !== "object") return undefined;
    return Object.entries(raw).map(([k, v]) => ({
      index: Number(k),
      value: (v === 0 ? 0 : 1) as 0 | 1,
    }));
  }, [session]);

  const applySession = useCallback((next: Consultationession) => {
    setSession(next);
    if (next.viewport) setViewport(next.viewport);
    if (!consensusNotesDirtyRef.current) setConsensusNotes(next.consensus_notes || "");
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getConsultation<Consultationession>(sessionId);
        if (!cancelled && data) applySession(data);
      } catch {
        notify("Failed to load consultation");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionId, applySession, notify]);

  useEffect(() => {
    let active = true;
    void fetchCurrentUser<Record<string, unknown>>()
      .then((user) => {
        if (active) setCurrentUser(user);
      })
      .catch((cause: unknown) => {
        if (active) {
          setCurrentUserError(
            cause instanceof Error ? cause.message : "Could not identify the signed-in user.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const room = connectConsultationRoom(sessionId, (event, payload) => {
      if (event === "session.snapshot" || event === "member.presence" || event === "poll.updated") {
        const consultation = payload.consultation as Consultationession | undefined;
        if (consultation) applySession(consultation);
      }
      if (event === "session.status") {
        const consultation = payload.consultation as Consultationession | undefined;
        if (consultation) applySession(consultation);
        else if (typeof payload.status === "string") {
          setSession((prev) => (prev ? { ...prev, status: payload.status as Consultationession["status"] } : prev));
        }
        if (
          payload.status === "COMPLETED" ||
          payload.status === "FINALIZED" ||
          payload.status === "AWAITING_CONCLUSION" ||
          String(payload.status).startsWith("ENDED")
        ) {
          setZoom(null);
          notify(
            payload.status === "AWAITING_CONCLUSION"
              ? "Meeting ended — the Chairman still needs to sign the conclusion"
              : `Session ${ConsultationStatusLabel(String(payload.status))}`,
          );
        }
      }
      if (event === "discussion.message") {
        const message = payload.message as DiscussionMessage | undefined;
        const consultation = payload.consultation as Consultationession | undefined;
        if (consultation) applySession(consultation);
        else if (message) {
          setSession((prev) => {
            if (!prev || prev.discussion?.some((item) => item.id === message.id)) return prev;
            return { ...prev, discussion: [...(prev.discussion || []), message] };
          });
        }
      }
      if (event === "canvas.viewport") {
        const next = payload.viewport as ConsultationViewport | undefined;
        if (next && (followChairRef.current || payload.actor === actor.username)) setViewport(next);
      }
      if (event === "canvas.cursor") {
        const cursorActor = String(payload.actor || "");
        if (!cursorActor) return;
        setCursors((prev) => ({
          ...prev,
          [cursorActor]: {
            actor: cursorActor,
            display_name: String(payload.display_name || cursorActor),
            initials: String(payload.initials || "??"),
            x: Number(payload.x || 0),
            y: Number(payload.y || 0),
          },
        }));
      }
      if (event === "canvas.mask_stroke") {
        if (payload.actor === actor.username) return;
        const indices = Array.isArray(payload.indices)
          ? (payload.indices as unknown[]).map((n) => Number(n)).filter(Number.isFinite)
          : [];
        const value = payload.value === 0 ? 0 : 1;
        if (indices.length > 0) {
          canvasRef.current?.applyRemoteStroke({ indices, value });
        }
      }
    });
    wsRef.current = room;
    return () => {
      room.close();
      wsRef.current = null;
    };
  }, [sessionId, applySession, notify, actor.username]);

  const handleStart = async () => {
    try {
      const result = await startConsultation(sessionId);
      if (!result) throw new Error("API offline");
      applySession(result.session as Consultationession);
      setZoom(result.zoom as ZoomJoinPayload);
      notify("Consultation is live");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Start failed");
    }
  };

  const handleJoin = async () => {
    try {
      const result = await joinConsultation(sessionId);
      if (!result) throw new Error("API offline");
      applySession(result.session as Consultationession);
      if (result.waiting) {
        notify("Waiting in the lobby until the Chairman starts");
        setZoom(null);
        return;
      }
      setZoom(result.zoom as ZoomJoinPayload);
      notify("Joined consultation room");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Join failed");
    }
  };

  const zoomBootRef = useRef(false);
  useEffect(() => {
    if (!session || zoom || zoomBootRef.current) return;
    if (readOnly || pendingAssignment || awaitingConclusion) return;
    const openable =
      session.status === "ASSIGNED" ||
      session.status === "WAITING" ||
      session.status === "SCHEDULED" ||
      session.status === "LIVE";
    if (!openable) return;
    if (session.status !== "LIVE" && !amChairForSession) return;
    zoomBootRef.current = true;
    if (amChairForSession && session.status !== "LIVE") void handleStart();
    else void handleJoin();
  }, [session, zoom, readOnly, pendingAssignment, awaitingConclusion, amChairForSession]);

  const handleLeave = async () => {
    try {
      await leaveConsultation(sessionId);
      setZoom(null);
      notify("Left consultation");
      onBack();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Leave failed");
    }
  };

  const handleEnd = async () => {
    try {
      const ended = (await endConsultation(sessionId)) as Consultationession | null;
      if (ended) applySession(ended);
      setZoom(null);
      notify("Meeting ended. Record the conclusion and sign the chart.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "End failed");
    }
  };

  const joinedCount =
    session?.members.filter((member) => member.presence === "IN_ROOM" || member.presence === "IN_LOBBY")
      .length ?? 0;

  useEffect(() => {
    document.documentElement.classList.add("sketch-immersive");
    return () => document.documentElement.classList.remove("sketch-immersive");
  }, []);

  const chairName =
    session?.members.find((member) => member.role_in_session === "Chair")?.display_name || "Unassigned";

  const onRailKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const order = ["discussion", "notes", "vote"] as const;
    const index = order.indexOf(rail);
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = order[(index + (event.key === "ArrowRight" ? 1 : order.length - 1)) % order.length];
    setRail(next);
    event.currentTarget.querySelector<HTMLButtonElement>(`#consult-tab-${next}`)?.focus();
  };

  return (
    <div className="consultation-workspace virtual-review-room sketch-live">
      <header className="sketch-live-bar">
        <button type="button" className="sketch-btn outline" onClick={onBack}>
          Back
        </button>
        <div className="consult-heading">
          <h1>Consultation</h1>
          <span className="data-figure">{session?.study_id || "Unassigned study"}</span>
        </div>
        <span className="sketch-chip crit">{session ? ConsultationStatusLabel(session.status) : "…"}</span>
        <div className="sketch-live-actions">
          {session && !readOnly && !inRoom && !awaitingConclusion && !pendingAssignment && amChairForSession && (
            <button type="button" className="primary-button" onClick={handleStart}>
              Start meeting
            </button>
          )}
          {session && !readOnly && inRoom && !zoom && (
            <button type="button" className="primary-button" onClick={handleJoin}>
              Join meeting
            </button>
          )}
          {session && !readOnly && !inRoom && !awaitingConclusion && !pendingAssignment && !amChairForSession && (
            <button type="button" className="secondary-button" onClick={handleJoin}>
              Join meeting
            </button>
          )}
          {amChairForSession && (inRoom || awaitingConclusion) && (
            <button type="button" className="primary-button" onClick={() => setFinalizeOpen(true)}>
              Review summary
            </button>
          )}
          {amChairForSession && inRoom && (
            <button type="button" className="sketch-btn danger" onClick={handleEnd}>
              End meeting
            </button>
          )}
          <button type="button" className="sketch-btn outline" onClick={handleLeave}>
            Leave
          </button>
        </div>
      </header>

      <div className="room-status-bar consult-case-strip">
        <span>Chair {chairName}</span>
        {session?.zoom_meeting_number && <span>Zoom <span className="data-figure">{formatMeetingNumber(session.zoom_meeting_number)}</span></span>}
        {inRoom && <button
          type="button"
          className="secondary-button small"
          aria-pressed={followChair}
          disabled={amChairForSession}
          onClick={() => setFollowChair((value) => !value)}
        >
          {amChairForSession
            ? "Broadcasting viewport"
            : followChair
              ? "Following chair"
              : "Follow chair"}
        </button>}
      </div>

      {pendingAssignment && (
        <p className="lifecycle-banner">
          Awaiting assignment of the chair and panel.
        </p>
      )}
      {awaitingConclusion && (
        <p className="lifecycle-banner">
          Meeting ended. The chair can finalize the conclusion.
        </p>
      )}

      <div className="consultation-layout">
        <div className="consultation-main-column">
          <CollaborativeCanvas
            ref={canvasRef}
            studyId={session?.study_id || ""}
            consultationId={session?.id || ""}
            viewport={viewport}
            readOnly={readOnly || !inRoom}
            isChair={amChairForSession}
            followChair={followChair}
            initialMaskOverrides={initialMaskOverrides}
            cursors={Object.values(cursors)}
            onViewportChange={(next) => {
              setViewport(next);
              wsRef.current?.send("canvas.viewport", {
                slice: next.slice,
                zoom: next.zoom,
                pan_x: next.pan_x,
                pan_y: next.pan_y,
              });
            }}
            onCursorMove={(x, y) => {
              wsRef.current?.send("canvas.cursor", { x, y });
            }}
            onStrokeCommit={(stroke) => {
              wsRef.current?.send("canvas.mask_stroke", {
                indices: stroke.indices,
                value: stroke.value,
              });
            }}
          />
        </div>

        <aside className="clinical-panel consult-rail">
          <ZoomVideoStrip
            zoom={zoom}
            active={!!session && !readOnly}
            members={session?.members || []}
            meetingNumber={session?.zoom_meeting_number}
            canInvite={(amChairForSession || role === "hod") && inRoom}
          />
          {currentUserError && <p className="muted-line" role="alert">{currentUserError}</p>}
          <div className="review-nav consult-rail-nav" role="tablist" aria-label="Consultation record" onKeyDown={onRailKey}>
            <button type="button" role="tab" id="consult-tab-discussion" aria-selected={rail === "discussion"} aria-controls="consult-panel-discussion" tabIndex={rail === "discussion" ? 0 : -1} onClick={() => setRail("discussion")}>
              <span>Discussion</span>
            </button>
            <button type="button" role="tab" id="consult-tab-notes" aria-selected={rail === "notes"} aria-controls="consult-panel-notes" tabIndex={rail === "notes" ? 0 : -1} onClick={() => setRail("notes")}>
              <span>Session notes</span>
            </button>
            <button type="button" role="tab" id="consult-tab-vote" aria-selected={rail === "vote"} aria-controls="consult-panel-vote" tabIndex={rail === "vote" ? 0 : -1} onClick={() => setRail("vote")}>
              <span>Vote</span>
            </button>
          </div>
          <div className="consult-rail-scroll">
            {rail === "discussion" ? (
              <div role="tabpanel" id="consult-panel-discussion" aria-labelledby="consult-tab-discussion">
                <div className="clinical-section">
                  <div className="section-title">
                    <span>Panel</span>
                    <em>{joinedCount} present</em>
                  </div>
                  <ul className="member-list">
                    {(session?.members || []).map((member) => (
                      <li key={member.user_id}>
                        <span className="avatar">{member.initials}</span>
                        <span>{member.display_name}
                          {member.employee_id && <> (<span className="data-figure">{member.employee_id}</span>)</>}, {member.role_in_session}
                        </span>
                        <em className="member-presence">
                          {{ INVITED: "Invited", IN_LOBBY: "In lobby", IN_ROOM: "In room", LEFT: "Left" }[member.presence]}
                        </em>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="clinical-section discussion-thread">
                  <div className="section-title">
                    <span>Shared discussion</span>
                  </div>
                  <ul className="discussion-list">
                    {(session?.discussion || []).map((message) => (
                      <li key={message.id}>
                        <strong>
                          {message.author}, {message.role_in_session}
                        </strong>
                        <time className="data-figure" dateTime={message.sent_at}>{message.sent_at.slice(11, 16)}</time>
                        <p>{message.text}</p>
                      </li>
                    ))}
                    {(session?.discussion || []).length === 0 && <li className="empty-row">No shared notes yet.</li>}
                  </ul>
                  <form
                    onSubmit={async (event) => {
                      event.preventDefault();
                      const text = noteDraft.trim();
                      if (!text) return;
                      setNoteBusy(true);
                      try {
                        const saved = (await postConsultationNote(sessionId, text)) as DiscussionMessage | null;
                        if (saved) {
                          setSession((prev) => {
                            if (!prev || prev.discussion?.some((item) => item.id === saved.id)) return prev;
                            return { ...prev, discussion: [...(prev.discussion || []), saved] };
                          });
                        }
                        setNoteDraft("");
                      } catch (err) {
                        notify(err instanceof Error ? err.message : "Note failed");
                      } finally {
                        setNoteBusy(false);
                      }
                    }}
                  >
                    <textarea
                      aria-label="Note to the consultation panel"
                      value={noteDraft}
                      rows={3}
                      disabled={readOnly || !session}
                      onChange={(event) => setNoteDraft(event.target.value)}
                      placeholder="Message the panel…"
                    />
                    <button type="submit" className="secondary-button" disabled={noteBusy || readOnly || !noteDraft.trim()}>
                      {noteBusy ? "Sending…" : "Post note"}
                    </button>
                  </form>
                </div>
              </div>
            ) : rail === "notes" ? (
              <div role="tabpanel" id="consult-panel-notes" aria-labelledby="consult-tab-notes">
                <div className="clinical-section">
                  <div className="section-title">
                    <span>Shared clinical note</span>
                  </div>
                  <textarea
                    className="consensus-notes-preview"
                    aria-label="Shared clinical note"
                    value={consensusNotes}
                    readOnly={!amChairForSession || (readOnly && !awaitingConclusion)}
                    onChange={(event) => {
                      consensusNotesDirtyRef.current = true;
                      setConsensusNotes(event.target.value);
                    }}
                    placeholder="The chair records the consultation conclusion here…"
                    rows={8}
                  />
                </div>
              </div>
            ) : (
              <div role="tabpanel" id="consult-panel-vote" aria-labelledby="consult-tab-vote">
                <MemberPollPanel
                  members={session?.members || []}
                  myAgreement={agreement}
                  myNote={agreementNote}
                  disabled={readOnly || session?.status !== "LIVE"}
                  submitting={voteBusy}
                  onAgreementChange={setAgreement}
                  onNoteChange={setAgreementNote}
                  notify={notify}
                  draftKey={`${sessionId}:agreement`}
                  onSubmit={async () => {
                    if (!agreement) return;
                    setVoteBusy(true);
                    try {
                      const updated = (await saveConsultationAgreement(
                        sessionId,
                        agreement,
                        agreementNote,
                      )) as Consultationession | null;
                      if (updated) applySession(updated);
                      notify("Vote saved");
                    } catch (err) {
                      notify(err instanceof Error ? err.message : "Vote failed");
                    } finally {
                      setVoteBusy(false);
                    }
                  }}
                />
              </div>
            )}
          </div>
        </aside>
      </div>

      <ConsensusFinalizeModal
        open={finalizeOpen}
        notes={consensusNotes}
        onNotesChange={setConsensusNotes}
        notify={notify}
        draftKey={`${sessionId}:consensus`}
        onClose={() => setFinalizeOpen(false)}
        onConfirm={async (stepUpPassword) => {
          const updated = (await submitConsultationConclusion(sessionId, {
            conclusion: consensusNotes,
            agreement: agreement || "Agree",
            agreement_note: agreementNote,
            step_up_password: stepUpPassword,
          })) as Consultationession | null;
          if (!updated) throw new Error("Could not sign the conclusion");
          applySession(updated);
          setZoom(null);
          setFinalizeOpen(false);
          notify("Conclusion signed into the chart");
        }}
      />
    </div>
  );
}
