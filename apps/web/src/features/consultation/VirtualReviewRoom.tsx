import { RoomViewport } from "./roomViewport";
import { RoomMask, type MaskDelta } from "../viewer/roomMask";
import type { ApiStudyRecord } from "../../hooks/useStudies";
import { StudyNote } from "./StudyNote";
import { Dialog, OpinionForm, Opinions, People, Review } from "./ConsultationPanel";
import { Icon } from "../shared/WorkspacePrimitives";
import { LoadingScreen } from "../shared/LoadingScreen";
import { useEntrance } from "./useEntrance";
import type { MeetingDevices } from "../../types/consultation.types";
import { JoinCheck } from "./ConsultationViews";
import { ConsensusReport } from "./ConsensusReport";
import type { Devices } from "./useMeetingDevices";
import type { SessionProfile } from "../../types/account.types";
import {
  Component,
  type ReactNode,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import type {
  OutlineOpinion,
  Consultationession,
  ConsultationViewport,
  DiscussionMessage,
  LiveKitJoinPayload,
} from "../../types/consultation.types";
import {
  CLOSED_CONSULTATION_STATUSES,
  ConsultationStatusLabel,
  sameClinician,
} from "../../types/consultation.types";
import {
  endConsultation,
  getStudyDetails,
  fetchCurrentUser,
  getConsultation,
  getAuthSessionVersion,
  JoinUnconfirmed,
  openConsultation,
  joinConsultation,
  leaveConsultation,
  postConsultationNote,
  panelEntry,
  startConsultation,
  submitConsultationConclusion,
} from "../../services/workspaceApi";
import { connectConsultationRoom } from "../../services/websocketService";
import { CollaborativeCanvas, loadViewer, type CursorPeer, type CollaborativeCanvasHandle } from "./CollaborativeCanvas";
import { MemberPollPanel } from "./MemberPollPanel";
import { ConsensusFinalizeModal } from "./ConsensusFinalizeModal";
import "../radiologist/reading-station.css";
import "./meeting.css";
import { SessionWaiting } from "./SessionWaiting";

const loadVideo = () => import("./LiveKitVideoStrip").then(m => ({ default: m.LiveKitVideoStrip }));
function RoomVideo(props: React.ComponentProps<typeof import("./LiveKitVideoStrip").LiveKitVideoStrip>) {
  const [Video] = useState(() => lazy(loadVideo));
  return <Suspense fallback={<span role="status">Connecting…</span>}><Video {...props} /></Suspense>;
}

class RoomBoundary extends Component<{
  children: ReactNode;
  label: string;
  onFailure?: () => void;
}, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure?.(); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div role="alert">
      <p>{this.props.label} could not load.</p>
      <button type="button" className="secondary-button" onClick={() => this.setState({ failed: false })}>
        Retry {this.props.label}
      </button>
    </div>;
  }
}

type Role = "radiologist" | "physician" | "hod" | "it";

type Props = {
  sessionId: string;
  profile?: SessionProfile | null;
  initialMedia?: LiveKitJoinPayload | null;
  role: Role;
  onBack: () => void;
  navigate?: (page: "Worklist" | "Reports" | "Consultation") => void;
  notify: (message: string) => void;
};

type RailTab = "discussion" | "notes" | "vote" | "participants";

function ChatEntry({ message }: { message: DiscussionMessage }) {
  const time = (
    <time className="data-figure" dateTime={message.sent_at}>
      {new Date(message.sent_at).toLocaleTimeString("en-GB", {
        hourCycle: "h23",
        hour: "2-digit",
        minute: "2-digit",
      })}
    </time>
  );
  if (message.role_in_session === "System" && message.username === "system") {
    const notice = message.text.replace(/ (joined|left) the (?:meeting|room)\.?$/, " $1 the room");
    return (
      <li className="meeting-notice">
        <span>{notice}<span aria-hidden="true"> · </span>{time}</span>
      </li>
    );
  }
  return (
    <li>
      <div className="meeting-message-meta">
        <span>{message.author}</span>
        <span aria-hidden="true">·</span>
        {time}
      </div>
      <p>{message.text}</p>
    </li>
  );
}


const ROOM_REQUEST_TIMEOUT_MS = 20_000;
const MIN_RAIL_WIDTH = 280;
const MAX_RAIL_WIDTH = 620;

export function VirtualReviewRoom(props: Props) {
  return <RoomBoundary key={props.sessionId} label="consultation">
    <RoomContent {...props} />
  </RoomBoundary>;
}

function RoomContent({
  sessionId,
  profile,
  initialMedia,
  role,
  onBack,
  notify,
  navigate,
}: Props) {
  const [session, setSession] = useState<Consultationession | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "error" | "empty" | "success">("loading");
  const [attempt, setAttempt] = useState(0);
  const [media, setMedia] = useState<LiveKitJoinPayload | null | undefined>(initialMedia);
  const [opinion, setOpinion] = useState<{ choice?: OutlineOpinion; text: string }>();

  const [consensusNotes, setConsensusNotes] = useState("");
  const [finalizeOpen, setFinalizeOpen] = useState(false);
  const [unacknowledged, setPendingEdits] = useState(0);
  const [savingRevision, setSavingRevision] = useState(0);
  const pendingEdits = unacknowledged + (savingRevision ? 1 : 0);
  const [viewerFailed, setViewerFailed] = useState(false);
  const [syncFailed, setSyncError] = useState(false);
  const [disconnected, setDisconnected] = useState(false);
  const syncError = syncFailed || disconnected;
  const outstanding = useRef(0);
  const [voteBusy, setVoteBusy] = useState(false);
  const cursorExpiry = useRef(new Map<string, number>());
  const [cursors, setCursors] = useState<Record<string, CursorPeer>>({});
  const sharedView = useMemo(() => new RoomViewport(), [sessionId]);
  const [viewport, setViewport] = useState(() => sharedView.current());
  const [noteDraft, setNoteDraft] = useState("");
  const [noteBusy, setNoteBusy] = useState(false);
  const [rail, setRail] = useState<RailTab>("discussion");
  const [railWidth, setRailWidth] = useState<number | null>(null);
  const [resizingRail, setResizingRail] = useState(false);
  const resizeState = useRef<{ startX: number; startWidth: number } | null>(null);
  const [resolvedUser, setCurrentUser] = useState<SessionProfile | null>(null);
  const currentUser = profile?.username ? profile : resolvedUser;
  const [currentUserError, setCurrentUserError] = useState("");
  const consensusNotesDirtyRef = useRef(false);

  const wsRef = useRef<ReturnType<typeof connectConsultationRoom> | null>(null);
  const notifyRef = useRef(notify);
  notifyRef.current = notify;
  const canvasRef = useRef<CollaborativeCanvasHandle | null>(null);
  const actor = {
    id: currentUser?.id ?? "",
    username: currentUser?.username ?? "",
    employeeId: currentUser?.employee_id ?? "",
  };
  const readOnly = !session || CLOSED_CONSULTATION_STATUSES.includes(session.status);
  const awaitingConclusion = session?.status === "AWAITING_CONCLUSION";
  const pendingAssignment = session?.status === "PENDING_ASSIGNMENT";
  const inRoom = session?.status === "LIVE";
  const [study, setStudy] = useState<ApiStudyRecord>();
  const [metrics, setMetrics] = useState<{ studyId: string; volume: number; clusters: number }>();
  const [studyFailed, setStudyFailed] = useState(false);
  const [studyAttempt, setStudyAttempt] = useState(0);
  const [review, setReview] = useState(false);
  const mediaActive = useRef(false);
  const [memberDevices, setMemberDevices] = useState<MeetingDevices>(() => new Map());
  const [hands, setHands] = useState<Record<string, boolean>>({});
  const [ending, setEnding] = useState(false);
  const [roomElement, setRoomElement] = useState<HTMLDivElement | null>(null);
  const me = session?.members.find((m) => sameClinician(actor, m));
  useEffect(() => setOpinion(undefined), [sessionId, me?.user_id]);
  const submittedOpinion = session?.opinions?.find(o => o.choice && o.author_id === me?.user_id);
  const amChairForSession = me?.role_in_session === "Chair";
  const studyId = session?.study_id;
  const canReadImaging = !!me && !session?.invitation_status && role !== "it";
  const showStudy = canReadImaging;
  const remoteMeeting = session?.meeting_method !== "In person";
  useEffect(() => {
    if (!canReadImaging || !inRoom || !remoteMeeting) return;
    // Load code during device selection. No camera, microphone or room connection yet.
    void loadVideo().catch(() => {});
  }, [canReadImaging, inRoom, remoteMeeting]);
  useEffect(() => {
    if (!resizingRail) return;
    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const onMove = (e: PointerEvent) => {
      if (!resizeState.current) return;
      const delta = resizeState.current.startX - e.clientX;
      const maxAllowed = Math.min(
        MAX_RAIL_WIDTH,
        Math.max(MIN_RAIL_WIDTH, window.innerWidth - 420),
      );
      const nextWidth = Math.min(
        maxAllowed,
        Math.max(MIN_RAIL_WIDTH, resizeState.current.startWidth + delta),
      );
      setRailWidth(nextWidth);
    };

    const onUp = () => {
      resizeState.current = null;
      setResizingRail(false);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [resizingRail]);

  useEffect(() => {
    if (!studyId || !showStudy) return;
    let active = true;
    // Only prepare an authorized room's metadata and viewer code. The
    // revision is still validated against the DWI grid before display.
    void loadViewer().catch(() => {});
    void import("../../services/niftiDataset").then(m => m.fetchStudySeriesPaths(studyId, sessionId)).catch(() => {});
    setStudyFailed(false);
    setStudy(undefined);
    void getStudyDetails<ApiStudyRecord>(studyId, sessionId)
      .then((result) => {
        if (!active) return;
        if (result?.id === studyId) setStudy(result);
        else setStudyFailed(true);
      })
      .catch(() => {
        if (active) setStudyFailed(true);
      });
    return () => {
      active = false;
    };
  }, [studyId, sessionId, showStudy, studyAttempt]);

  const roomMask = useMemo(() => new RoomMask(), [sessionId]);
  const applyDelta = useCallback((delta: MaskDelta) => canvasRef.current?.applyRemoteStroke(delta), []);
  const flushViewport = useCallback(() => {
    const sent = sharedView.flush((patch, id) =>
      wsRef.current?.send("canvas.viewport", { ...patch, request_id: id }) ?? false);
    if (!sent) notifyRef.current("The room connection is unavailable.");
    setViewport(sharedView.current());
  }, [sharedView]);

  const applySession = useCallback((next: Consultationession) => {
    if (next.mask_overrides && next.mask_revision)
      roomMask.snapshot(next.mask_revision, next.mask_overrides, applyDelta);
    setSession(next);
    setLoadState("success");
    if (next.viewport) setViewport(sharedView.receive(next.viewport, next.viewport_revision ?? 0));
    if (!consensusNotesDirtyRef.current) setConsensusNotes(next.consensus_notes || "");
  }, [roomMask, applyDelta, sharedView]);

  const latestRoomEvent = useRef(0);
  const admission = useRef<AbortController | null>(null);
  const confirmPresence = useRef<((snapshot: Consultationession) => void) | null>(null);
  const [connectingMedia, setConnectingMedia] = useState(false);
  useEffect(() => () => admission.current?.abort(), [sessionId]);
  useEffect(() => {
    let cancelled = false;
    const version = latestRoomEvent.current;
    (async () => {
      // StrictMode tears down its first mount before this microtask runs.
      await Promise.resolve();
      if (cancelled) return;
      try {
        const signal = AbortSignal.timeout(ROOM_REQUEST_TIMEOUT_MS);
        const data = await (attempt ? getConsultation<Consultationession>(sessionId, signal)
          : openConsultation(sessionId, signal));
        if (!cancelled && version === latestRoomEvent.current) {
          if (data) applySession(data);
          else setLoadState((state) => (state === "success" ? state : "empty"));
        }
      } catch {
        if (!cancelled) setLoadState((state) => (state === "success" ? state : "error"));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionId, applySession, attempt]);

  useEffect(() => {
    if (profile?.username) return;
    let active = true;
    void Promise.resolve().then(() => active ? fetchCurrentUser(AbortSignal.timeout(ROOM_REQUEST_TIMEOUT_MS)) : null)
      .then((user) => {
        if (active && user) setCurrentUser(user);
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
  }, [profile]);

  useEffect(() => {
    if (!actor.username) return;
    const expiry = cursorExpiry.current;
    let active = true;
    let recovering = false;
    const recoverMask = async () => {
      recovering = true;
      try {
        const snapshot = await getConsultation<Consultationession>(sessionId);
        if (!active) return;
        if (snapshot?.mask_overrides && snapshot.mask_revision)
          roomMask.snapshot(snapshot.mask_revision, snapshot.mask_overrides, applyDelta);
        else setSyncError(true);
      } catch {
        if (active) setSyncError(true);
      } finally {
        recovering = false;
      }
    };
    const room = connectConsultationRoom(sessionId, (event, payload) => {
      if (event === "session.snapshot" || event === "member.presence" || event === "poll.updated") {
        const consultation = payload.consultation as Consultationession | undefined;
        if (consultation) {
          latestRoomEvent.current++;
          if (event === "session.snapshot") {
            setDisconnected(false);
            setSavingRevision(consultation.mask_pending ? consultation.mask_revision ?? 0 : 0);
          }
          applySession(consultation);
          if (event === "member.presence" || event === "session.snapshot")
            confirmPresence.current?.(consultation);
          setHands((previous) =>
            Object.fromEntries(
              Object.entries(previous).filter(([name]) =>
                consultation.members.some((m) => m.username === name && m.presence === "IN_ROOM"),
              ),
            ),
          );
        }
      }
      if (event === "session.status") {
        const consultation = payload.consultation as Consultationession | undefined;
        if (consultation) applySession(consultation);
        else if (typeof payload.status === "string") {
          setSession((prev) =>
            prev ? { ...prev, status: payload.status as Consultationession["status"] } : prev,
          );
        }
        if (
          payload.status === "COMPLETED" ||
          payload.status === "FINALIZED" ||
          payload.status === "AWAITING_CONCLUSION" ||
          String(payload.status).startsWith("ENDED")
        ) {
          admission.current?.abort();
          setConnectingMedia(false);
          setMedia(null);
          notifyRef.current(
            payload.status === "AWAITING_CONCLUSION"
              ? "Meeting ended. Awaiting conclusion."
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
      if (event === "room.signal") {
        const name = String(payload.actor);
        const signal = String(payload.signal);
        if (signal === "raise" || signal === "lower") {
          setHands((previous) => ({ ...previous, [name]: signal === "raise" }));
        }
        if (signal !== "lower" && mediaActive.current)
          notifyRef.current(`${payload.display_name} ${signal === "raise" ? "raised a hand" : signal}`);
      }
      if (event === "canvas.viewport" || event === "canvas.sync") {
        const next = payload.viewport as ConsultationViewport | undefined;
        const id = event === "canvas.sync" ? payload.through : payload.request_id;
        const revision = Number(payload.viewport_revision ?? 0);
        if (next && (event === "canvas.viewport" || sharedView.needsSync(revision, id))) {
          sharedView.receive(next, revision, typeof id === "string" ? id : undefined);
          flushViewport();
        }
        if (event === "canvas.sync" && Number(payload.mask_revision) > roomMask.version && !recovering) {
          void recoverMask();
        }
      }
      if (event === "canvas.viewport_rejected") {
        sharedView.reject(String(payload.request_id));
        flushViewport();
        notifyRef.current("The room could not apply this view change.");
      }
      if (event === "canvas.cursor") {
        const cursorActor = String(payload.actor || "");
        if (!cursorActor || cursorActor === actor.username) return;
        window.clearTimeout(expiry.get(cursorActor));
        expiry.set(
          cursorActor,
          window.setTimeout(() => {
            expiry.delete(cursorActor);
            setCursors((prev) => {
              const next = { ...prev };
              delete next[cursorActor];
              return next;
            });
          }, 1800),
        );
        setCursors((prev) => ({
          ...prev,
          [cursorActor]: {
            actor: cursorActor,
            display_name: String(payload.display_name || cursorActor),
            initials: String(payload.initials || "??"),
            slice: typeof payload.slice === "number" ? payload.slice : undefined,
            point: Array.isArray(payload.world) && payload.world.length === 3 &&
              payload.world.every(Number.isFinite) && typeof payload.sequence === "number"
              ? { world: payload.world as [number, number, number], sequence: payload.sequence }
              : undefined,
            x: Number(payload.x || 0),
            y: Number(payload.y || 0),
          },
        }));
      }
      if (event === "canvas.rejected" || event === "connection.lost") {
        if (event === "connection.lost") {
          setViewport(sharedView.disconnect());
          setDisconnected(true);
          setCursors({});
        }
        if (event === "canvas.rejected" || outstanding.current) setSyncError(true);
        outstanding.current = 0;
        setPendingEdits(0);
      }
      if (event === "canvas.saved") {
        const saved = Number(payload.revision);
        setSavingRevision((pending) => pending <= saved ? 0 : pending);
      }
      if (event === "canvas.mask_stroke") {
        if (payload.actor === actor.username) {
          outstanding.current = Math.max(0, outstanding.current - 1);
          setPendingEdits(outstanding.current);
        }
        const indices = Array.isArray(payload.indices)
          ? (payload.indices as unknown[]).map((n) => Number(n)).filter(Number.isFinite)
          : [];
        const value = payload.value === 0 ? 0 : 1;
        if (indices.length > 0) {
          const revision = Number(payload.revision);
          if (!Number.isSafeInteger(revision) || revision < 1) return setSyncError(true);
          if (payload.pending) setSavingRevision(revision);
          const gap = roomMask.receive(revision, { indices, value }, applyDelta);
          if (gap && !recovering) void recoverMask();
        }
      }
    });
    wsRef.current = room;
    return () => {
      active = false;
      sharedView.disconnect();
      expiry.forEach((timer) => window.clearTimeout(timer));
      expiry.clear();
      room.close();
      wsRef.current = null;
    };
  }, [sessionId, applySession, actor.username, roomMask, applyDelta, sharedView, flushViewport]);

  useEffect(() => {
    if (!inRoom || me?.presence !== "IN_ROOM") return;
    const check = () => {
      if (!document.hidden) wsRef.current?.send("canvas.sync", { through: sharedView.through });
    };
    const timer = window.setInterval(check, 1500);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [inRoom, me?.presence, sharedView]);

  const handleStart = async () => {
    const result = await startConsultation(sessionId, AbortSignal.timeout(ROOM_REQUEST_TIMEOUT_MS));
    if (!result) throw new Error("API offline");
    applySession(result.session as Consultationession);
    setMedia(result.livekit ?? null);
    notify("Consultation is live");
  };

  const handleJoin = async () => {
    if (admission.current) return;
    const controller = new AbortController();
    admission.current = controller;
    const version = getAuthSessionVersion();
    let confirmed = false;
    // The server publishes presence after committing the join, before it
    // returns the HTTP body. Only a fresh transition for this click counts.
    confirmPresence.current = snapshot => {
      if (confirmed || media !== undefined || !me?.user_id || controller.signal.aborted ||
          getAuthSessionVersion() !== version || snapshot.id !== sessionId ||
          snapshot.status !== "LIVE" || snapshot.invitation_status) return;
      const member = snapshot.members.find(m => m.user_id === me.user_id);
      if (member?.presence !== "IN_ROOM" ||
          (me.presence === "IN_ROOM" && (!member.joined_at || member.joined_at === me.joined_at))) return;
      confirmed = true;
      setConnectingMedia(true);
      setMedia(null);
    };
    try {
      const result = await joinConsultation(sessionId, controller.signal, me?.user_id);
      if (controller.signal.aborted || version !== getAuthSessionVersion()) return;
      if (!result) throw new Error("Sign in to join the consultation.");
      // A delayed POST must not roll back a newer live session snapshot.
      if (!confirmed) applySession(result.session);
      if (result.waiting && !confirmed) {
        notify("Waiting in the lobby until the Chairman starts");
        setMedia(undefined);
        return;
      }
      setMedia(result.livekit ?? null);
      if (media === undefined) notify("Joined consultation room");
    } catch (cause) {
      if (controller.signal.aborted || version !== getAuthSessionVersion()) return;
      if (confirmed && cause instanceof JoinUnconfirmed) return;
      if (confirmed) setMedia(undefined);
      throw cause;
    } finally {
      if (admission.current === controller) {
        admission.current = null;
        confirmPresence.current = null;
        setConnectingMedia(false);
      }
    }
  };

  const [devices, setDevices] = useState<Devices>({ audio: false, video: false });
  mediaActive.current = inRoom && media !== undefined;
  const [focus, setFocus] = useState(false);
  useEffect(() => {
    if (!focus) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) setFocus(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [focus]);

  const handleLeave = async (destination?: "Worklist" | "Reports" | "Consultation") => {
    try {
      admission.current?.abort();
      setMedia(undefined);
      await leaveConsultation(sessionId);
      notify("Left consultation");
      if (destination && navigate) navigate(destination);
      else onBack();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Leave failed");
    }
  };

  const handleEnd = async () => {
    try {
      const ended = (await endConsultation(sessionId)) as Consultationession | null;
      if (ended) applySession(ended);
      setMedia(null);
      notify("Meeting ended. Awaiting conclusion.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "End failed");
    }
  };

  useEffect(() => {
    document.documentElement.classList.add("sketch-immersive");
    return () => document.documentElement.classList.remove("sketch-immersive");
  }, []);

  const onRailKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const order: RailTab[] = ["discussion", "notes", "vote", "participants"];
    const index = order.indexOf(rail);
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next =
      order[(index + (event.key === "ArrowRight" ? 1 : order.length - 1)) % order.length];
    if (next === "discussion") pinnedToLatest.current = true;
    setRail(next);
    event.currentTarget.querySelector<HTMLButtonElement>(`#consult-tab-${next}`)?.focus();
  };

  const messages = useRef<HTMLUListElement>(null);
  const pinnedToLatest = useRef(true);
  useEffect(() => {
    const list = messages.current;
    if (list && pinnedToLatest.current) list.scrollTop = list.scrollHeight;
  }, [session?.discussion?.length, rail, media]);

  const panel = useEntrance<HTMLDivElement>(
    session && !focus && (media !== undefined || review) ? rail : false,
    true,
  );
  const previousRail = useRef(rail);
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
    if (previousRail.current !== rail && window.matchMedia("(max-width: 1000px), (max-height: 600px)").matches) {
      // Expose the whole stacked panel before an action near its end opens a dialog.
      panel.current?.closest(".consult-rail")?.scrollIntoView({ block: "start", behavior: "instant" });
    }
    previousRail.current = rail;
  }, [rail, panel]);

  if (!session && loadState === "loading") {
    return <LoadingScreen message="Loading consultation…" onBack={onBack} />;
  }

  if (!session) {
    return (
      <section className="panel workspace-state" data-state={loadState}>
        <h1>Consultation</h1>
        <p role={loadState === "error" ? "alert" : "status"}>
          {loadState === "error"
            ? "Could not load this consultation."
            : "This consultation is unavailable."}
        </p>
        <div className="workspace-state-actions">
          <button type="button" className="secondary-button" onClick={onBack}>
            Back to consultations
          </button>
          {loadState === "error" && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setLoadState("loading");
                setAttempt((value) => value + 1);
              }}
            >
              Retry
            </button>
          )}
        </div>
      </section>
    );
  }

  if (!currentUser && !currentUserError && (!canReadImaging || pendingAssignment)) {
    return <LoadingScreen message="Checking membership…" onBack={onBack} />;
  }

  if (pendingAssignment && canReadImaging && currentUser)
    return <SessionWaiting s={session} study={study} onBack={onBack} />;

  if (!canReadImaging || pendingAssignment)
    return (
      <section className="panel workspace-state">
        <h1>Consultation {session.id}</h1>
        {!currentUser ? (
          <p>{currentUserError}</p>
        ) : (
          <p>Membership required. Check your invitations in Consultation.</p>
        )}
        <button className="secondary-button" onClick={onBack}>
          Back to consultations
        </button>
      </section>
    );

  if (
    media === undefined &&
    (inRoom || ["ASSIGNED", "WAITING", "SCHEDULED"].includes(session.status))
  ) {
    return (
      <JoinCheck
        session={session}
        study={study}
        chair={amChairForSession}
        back={() => void handleLeave("Consultation")}
        enter={async (choices) => {
          // Fetch the viewer module in parallel with admission, never patient data.
          void loadViewer().catch(() => {});
          setDevices(choices);
          await (inRoom ? handleJoin() : handleStart());
        }}
      />
    );
  }

  const video = session.meeting_method !== "In person" && inRoom && media !== undefined && (
    connectingMedia ? <span role="status">Connecting audio and video…</span> :
    <RoomBoundary label="media">
      <RoomVideo
        devices={devices}
        onDevices={setMemberDevices}
        connection={media}
        raised={!!hands[actor.username]}
        signal={(signal) => {
          if (!wsRef.current?.send("room.signal", { signal })) notify("Room connection unavailable");
        }}
        retry={handleJoin}
      />
    </RoomBoundary>
  );
  const canWrite = amChairForSession && (inRoom || awaitingConclusion);
  return (
    <>
      {(readOnly || awaitingConclusion) && !review ? (
        <ConsensusReport
          key={session.id}
          study={study}
          session={session}
          canEdit={amChairForSession && awaitingConclusion}
          close={() => (navigate ? navigate("Consultation") : onBack())}
          review={canReadImaging ? () => setReview(true) : undefined}
          onFinalize={(conclusion) => {
            consensusNotesDirtyRef.current = true;
            setConsensusNotes(conclusion);
            setFinalizeOpen(true);
          }}
        />
      ) : (
        <div
          ref={setRoomElement}
          className="consultation-workspace virtual-review-room sketch-live cx-room meeting"
          data-focus={focus}
        >
          <header data-ui-region="header" className="sketch-live-bar">
            <button
              type="button"
              className="sketch-btn outline"
              aria-label={readOnly || awaitingConclusion ? "Summary" : "Back"}
              onClick={
                inRoom
                  ? () => void handleLeave()
                  : readOnly || awaitingConclusion
                    ? () => setReview(false)
                    : onBack
              }
            >
              <span className="cx-back">
                <Icon name="arrow" />
              </span>
              {readOnly || awaitingConclusion ? "Summary" : "Consultations"}
            </button>
            <h1>{session.study_id}</h1>
            <span className="sketch-chip crit">
              {ConsultationStatusLabel(session.status)}{" "}
              {inRoom && session.started_at && <Elapsed start={session.started_at} />}
            </span>
            <dl className="meeting-meta">
              <div>
                <dt>Patient</dt>
                <dd>
                  {study?.patient || session.case_summary?.patient} · {study?.age ?? session.case_summary?.age ?? "—"}
                  {study?.sex?.[0]?.toUpperCase() || session.case_summary?.sex}
                </dd>
              </div>
              <div>
                <dt>NIHSS</dt>
                <dd>{study?.nihss ?? "—"}</dd>
              </div>
              <div>
                <dt>Consultation</dt>
                <dd>{session.id}</dd>
              </div>
            </dl>
            <div className="sketch-live-actions">
              {studyFailed && (
                <button onClick={() => setStudyAttempt((n) => n + 1)}>Retry study details</button>
              )}
              {inRoom && syncError && (
                <span role="alert">
                  {syncFailed ? "Outline sync interrupted. Leave and reopen to load the saved version."
                      : "Reconnecting to the shared outline…"}
                </span>
              )}
              {inRoom && !syncError && pendingEdits > 0 && (
                <span role="status">Saving outline…</span>
              )}
              {canWrite && (focus || (awaitingConclusion && rail !== "vote")) && (
                <button
                  type="button"
                  className="primary-button"
                  disabled={pendingEdits > 0 || syncError || viewerFailed}
                  onClick={() => setFinalizeOpen(true)}
                >
                  Finalize consensus
                </button>
              )}
              {amChairForSession && inRoom && (
                <button
                  type="button"
                  className="sketch-btn outline cx-end"
                  disabled={pendingEdits > 0 || syncError || viewerFailed}
                  onClick={() => setEnding(true)}
                >
                  End meeting
                </button>
              )}
            </div>
          </header>

          {awaitingConclusion && (
            <p className="lifecycle-banner">
              Meeting ended. The chair can finalize the conclusion.
            </p>
          )}

          <div data-ui-region="content" data-ui-padding="none" className="consultation-layout">
            <div className="consultation-main-column">
              {canReadImaging ? (
                <RoomBoundary label="MRI viewer" onFailure={() => { setMetrics(undefined); setViewerFailed(true); }}>
                  <CollaborativeCanvas
                    key={session.id + ":" + session.study_id}
                    ref={canvasRef}
                    studyId={session.study_id}
                    onViewerReady={() => setViewerFailed(false)}
                    onViewerFailure={() => { setMetrics(undefined); setViewerFailed(true); }}
                    onMeasurements={setMetrics}
                    territory={study?.territory}

                    suggested={
                      study?.inference_mode === "primary" && study.inference_status === "COMPLETED" &&
                      study.mask_type === "AI_DRAFT" && study.measurement_available === true
                        ? study.volume
                        : undefined
                    }
                    saving={pendingEdits > 0}
                    syncError={syncError}
                    focus={focus}
                    toggleFocus={() => setFocus(!focus)}
                    consultationId={session?.id || ""}
                    viewport={viewport}
                    readOnly={role !== "radiologist" || readOnly || !inRoom || syncError}
                    initialMaskOverrides={() => roomMask.initial()}
                    cursors={
                      inRoom ? Object.values(cursors) : []
                    }
                    onViewportChange={(patch) => {
                      if (!inRoom) {
                        setViewport((current) => ({ ...current, ...patch }));
                        return;
                      }
                      if (me?.presence !== "IN_ROOM" || disconnected) return;
                      const current = sharedView.current();
                      if (Object.entries(patch).every(([key, value]) =>
                        current[key as keyof ConsultationViewport] === value)) return;
                      sharedView.stage(patch);
                      flushViewport();
                    }}
                    onCursorMove={(x, y, slice, point) => {
                      if (inRoom) wsRef.current?.send("canvas.cursor", { x, y, slice, ...point });
                    }}
                    onStrokeCommit={(stroke, maskId) => {
                      for (let offset = 0; offset < stroke.indices.length; offset += 50000) {
                        const sent = wsRef.current?.send("canvas.mask_stroke", {
                          indices: stroke.indices.slice(offset, offset + 50000),
                          value: stroke.value,
                          mask_id: maskId,
                        });
                        if (sent) setPendingEdits(++outstanding.current);
                        else setSyncError(true);
                      }
                    }}
                  />
                </RoomBoundary>
              ) : (
                <p className="muted-line">
                  MRI and diagnostic notes are available to radiologists and stroke physicians.
                </p>
              )}
            </div>

            <aside
              data-ui-region="panel" className="clinical-panel consult-rail"
              data-resizing={resizingRail}
              style={railWidth === null ? undefined : { "--resized-rail": `${railWidth}px` } as React.CSSProperties}
            >
              <div
                className="consult-rail-resizer"
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize consultation panel"
                title="Drag to resize · Double-click to reset"
                onPointerDown={(e) => {
                  e.preventDefault();
                  resizeState.current = { startX: e.clientX, startWidth: e.currentTarget.closest("aside")!.getBoundingClientRect().width };
                  setResizingRail(true);
                }}
                onDoubleClick={() => setRailWidth(null)}
              />
              {currentUserError && (
                <p className="muted-line" role="alert">
                  {currentUserError}
                </p>
              )}
              <div
                data-ui-region="toolbar" className="review-nav consult-rail-nav"
                role="tablist"
                aria-label="Consultation record"
                onKeyDown={onRailKey}
              >
                <button
                  type="button"
                  role="tab"
                  id="consult-tab-discussion"
                  aria-selected={rail === "discussion"}
                  aria-controls="consult-panel-discussion"
                  tabIndex={rail === "discussion" ? 0 : -1}
                  onClick={() => {
                    pinnedToLatest.current = true;
                    setRail("discussion");
                  }}
                >
                  <span>Chat</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  id="consult-tab-notes"
                  aria-selected={rail === "notes"}
                  aria-controls="consult-panel-notes"
                  tabIndex={rail === "notes" ? 0 : -1}
                  onClick={() => setRail("notes")}
                >
                  <span>Note</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  id="consult-tab-vote"
                  aria-selected={rail === "vote"}
                  aria-controls="consult-panel-vote"
                  tabIndex={rail === "vote" ? 0 : -1}
                  onClick={() => setRail("vote")}
                >
                  <span>Opinions</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  id="consult-tab-participants"
                  aria-selected={rail === "participants"}
                  aria-controls="consult-panel-participants"
                  tabIndex={rail === "participants" ? 0 : -1}
                  onClick={() => setRail("participants")}
                >
                  <span>People</span>
                </button>
              </div>
              <div ref={panel} className="consult-rail-scroll">
                <div
                  role="tabpanel"
                  id="consult-panel-notes"
                  aria-labelledby="consult-tab-notes"
                  hidden={rail !== "notes"}
                >
                  {canReadImaging ? (
                      <StudyNote
                        key={session.id}
                        draftKey={inRoom && me?.presence === "IN_ROOM" ? session.id + ":diagnostic-note" : undefined}
                        active={rail === "notes"}
                        notify={notify}
                        study={study?.id === session.study_id ? study : undefined}
                        failed={studyFailed}
                        metrics={
                          !syncError && metrics?.studyId === session.study_id ? metrics : undefined
                        }
                        reload={() => setStudyAttempt((n) => n + 1)}
                      />
                  ) : <p>Diagnostic notes are available to clinical members only.</p>}
                </div>
                {rail === "notes" ? null : rail === "discussion" ? (
                  <div
                    role="tabpanel"
                    id="consult-panel-discussion"
                    aria-labelledby="consult-tab-discussion"
                  >
                    <div className="meeting-chat">
                      <ul
                        ref={messages}
                        className="meeting-messages"
                        role="log"
                        aria-label="Panel messages"
                        onScroll={({ currentTarget }) => {
                          pinnedToLatest.current =
                            currentTarget.scrollHeight -
                              currentTarget.clientHeight -
                              currentTarget.scrollTop <
                            48;
                        }}
                      >
                        {(session?.discussion || []).map((message) => (
                          <ChatEntry key={message.id} message={message} />
                        ))}
                        {(session?.discussion || []).length === 0 && (
                          <li className="empty-row">No messages yet.</li>
                        )}
                      </ul>
                      {inRoom && (
                        <form
                          data-ui-region="footer"
                          onSubmit={async (event) => {
                            event.preventDefault();
                            const text = noteDraft.trim();
                            if (!text || noteBusy) return;
                            setNoteBusy(true);
                            try {
                              const saved = (await postConsultationNote(
                                sessionId,
                                text,
                              )) as DiscussionMessage | null;
                              if (saved) {
                                setSession((prev) => {
                                  if (
                                    !prev ||
                                    prev.discussion?.some((item) => item.id === saved.id)
                                  )
                                    return prev;
                                  return {
                                    ...prev,
                                    discussion: [...(prev.discussion || []), saved],
                                  };
                                });
                              }
                              pinnedToLatest.current = true;
                              setNoteDraft("");
                            } catch (err) {
                              notify(err instanceof Error ? err.message : "Note failed");
                            } finally {
                              setNoteBusy(false);
                            }
                          }}
                        >
                          <textarea
                            aria-label="Message the room"
                            maxLength={500}
                            value={noteDraft}
                            rows={1}
                            disabled={noteBusy || readOnly || !session}
                            onChange={(event) => setNoteDraft(event.target.value)}
                            placeholder="Message the room"
                          />
                          <button
                            type="submit"
                            className="secondary-button"
                            disabled={noteBusy || readOnly || !noteDraft.trim()}
                          >
                            {noteBusy ? "Sending…" : "Send"}
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                ) : rail === "vote" ? (
                  <div role="tabpanel" id="consult-panel-vote" aria-labelledby="consult-tab-vote">
                    {inRoom && me && (
                      <MemberPollPanel
                        value={opinion ?? submittedOpinion ?? { text: "" }}
                        disabled={me.presence !== "IN_ROOM" || voteBusy}
                        submitting={voteBusy}
                        onChange={setOpinion}
                        onSubmit={async (choice, text) => {
                          setVoteBusy(true);
                          try {
                            applySession(await panelEntry(session.id, { action: "opinion", choice, text }));
                            setOpinion(undefined);
                            notify("Opinion submitted");
                          } catch (err) {
                            notify(err instanceof Error ? err.message : "Opinion submission failed");
                          } finally {
                            setVoteBusy(false);
                          }
                        }}
                      />
                    )}
                    {inRoom && me?.presence === "IN_ROOM" && (amChairForSession || me.user_id === session.secretary_id) && !!session.external?.length && (
                      <details>
                        <summary>Record an external opinion</summary>
                        <OpinionForm s={session} update={applySession} />
                      </details>
                    )}
                    {!canWrite && !!session.opinions?.length ? (
                      <details>
                        <summary>Submitted opinions</summary>
                        <Opinions s={session} />
                      </details>
                    ) : null}
                    {canWrite && (
                      <section className="cx-panel-fields">
                        <h3>Consultation conclusion</h3>
                        <details>
                          <summary>Review participants and opinions</summary>
                          <Review s={session} />
                        </details>
                        <textarea
                          aria-label="Consultation conclusion"
                          rows={5}
                          onFocus={(event) => {
                            // Keep the following action in view while editing in the stacked rail.
                            if (window.matchMedia("(max-width: 1000px), (max-height: 600px)").matches) {
                              event.currentTarget.closest(".cx-panel-fields")?.scrollIntoView({
                                block: "nearest",
                                behavior: "instant",
                              });
                            }
                          }}
                          value={consensusNotes}
                          onChange={(e) => {
                            consensusNotesDirtyRef.current = true;
                            setConsensusNotes(e.target.value);
                          }}
                        />
                        <button
                          className="primary-button"
                          disabled={pendingEdits > 0 || syncError || viewerFailed || !consensusNotes.trim()}
                          onClick={() => setFinalizeOpen(true)}
                        >
                          Finalize consensus
                        </button>
                      </section>
                    )}
                    {readOnly && <p>{session.conclusion || session.consensus_notes}</p>}
                  </div>
                ) : (
                  <div
                    role="tabpanel"
                    id="consult-panel-participants"
                    aria-labelledby="consult-tab-participants"
                  >
                    <People
                      dialogHost={roomElement}
                      s={session}
                      chair={amChairForSession && inRoom}
                      hands={hands}
                      devices={memberDevices}
                      update={applySession}
                    />
                  </div>
                )}
              </div>
            </aside>
          </div>

          {inRoom && (
            <footer data-ui-region="footer" className="cx-dock">
              {video}
              <button className="sketch-btn danger" onClick={() => void handleLeave()}>
                <Icon name="logout" size={16} />
                Leave meeting
              </button>
            </footer>
          )}
        </div>
      )}
      {ending && inRoom && amChairForSession && (
        <Dialog title="End meeting?" close={() => setEnding(false)}>
          <div className="cx-secretary">
            <button
              type="button"
              className="cx-secretary-close"
              aria-label="Close"
              onClick={() => setEnding(false)}
            >
              <Icon name="x" size={16} />
            </button>
            <p>
              End the meeting for all participants? You can review the submitted opinions and
              finalize the conclusion later.
            </p>
            <p className="cx-secretary-note">To leave without ending it for others, use Leave.</p>
            <div className="cx-panel-buttons">
              <button type="button" onClick={() => setEnding(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="cx-end-danger"
                disabled={pendingEdits > 0 || syncError || viewerFailed}
                onClick={() => {
                  setEnding(false);
                  void handleEnd();
                }}
              >
                End meeting
              </button>
            </div>
          </div>
        </Dialog>
      )}
      <ConsensusFinalizeModal
        session={session}
        key={finalizeOpen ? "open" : "closed"}
        open={finalizeOpen && canWrite && !viewerFailed && !syncError && pendingEdits === 0}
        notes={consensusNotes}
        onNotesChange={(value) => {
          consensusNotesDirtyRef.current = true;
          setConsensusNotes(value);
        }}
        notify={notify}
        draftKey={`${sessionId}:consensus`}
        onClose={() => setFinalizeOpen(false)}
        onConfirm={async (stepUpPassword) => {
          const updated = (await submitConsultationConclusion(sessionId, {
            conclusion: consensusNotes,

            step_up_password: stepUpPassword,
          })) as Consultationession | null;
          if (!updated) throw new Error("Could not sign the conclusion");
          applySession(updated);
          setMedia(null);
          setReview(false);
          setFinalizeOpen(false);
          notify("Conclusion signed into the chart");
        }}
      />
    </>
  );
}

function Elapsed({ start }: { start: string }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.floor((now - Date.parse(start)) / 1000));
  if (!Number.isFinite(seconds)) return null;
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60];
  if (seconds >= 3600) parts.unshift(Math.floor(seconds / 3600));
  return <time>{parts.map((value) => String(value).padStart(2, "0")).join(":")}</time>;
}
