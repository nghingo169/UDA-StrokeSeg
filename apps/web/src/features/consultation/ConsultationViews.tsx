import { Review, Facts, stamp } from "./ConsultationPanel";
import type { ApiStudyRecord } from "../../hooks/useStudies";
import { useEffect, useRef, useState } from "react";
import { Icon } from "../shared/WorkspacePrimitives";
import mark from "../shared/strokeseg-mark.svg";
import { useEntrance } from "./useEntrance";
import type { Consultationession } from "../../types/consultation.types";
import { agreementLabel } from "./MemberPollPanel";
import "./consultation.css";
import "./waiting-room.css";

import { deviceRows, playSpeakerTest, useMeetingDevices, type Device, type Devices, type Input } from "./useMeetingDevices";

type Navigation = {
  initials: string;
  navigate?: (page: "Worklist" | "Reports" | "Consultation") => void;
};

function TopBar({ navigate, close }: { navigate?: Navigation["navigate"]; close: () => void }) {
  return (
    <nav className="cx-top" aria-label="Consultation navigation" data-ui-region="page-header">
      <strong>
        <img width="30" height="30" alt="" src={mark} />
        UDA-StrokeSeg
      </strong>
      {navigate && <button onClick={() => navigate("Worklist")}>Worklist</button>}
      <button aria-current="page" onClick={close}>
        Consultation
      </button>
      {navigate && <button onClick={() => navigate("Reports")}>Reports</button>}
      <span aria-hidden="true">
        <Icon name="user" size={18} />
      </span>
    </nav>
  );
}

export function JoinCheck({
  study,
  session,
  chair,
  back,
  enter,
}: {
  study?: ApiStudyRecord;
  session: Consultationession;
  chair: boolean;
  back: () => void;
  enter: (devices: Devices) => Promise<void>;
}) {
  const ref = useEntrance(true, true);
  const video = useRef<HTMLVideoElement>(null);
  const tracks = useRef<Partial<Record<Input, MediaStreamTrack>>>({});
  const [labels, setLabels] = useState({ audio: "", video: "" });
  const [busy, setBusy] = useState(false);
  const admitting = useRef(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");
  const remote = session.meeting_method !== "In person";
  const { selected, setSelected, refresh, options, missing, hidden, canRouteSound } = useMeetingDevices(remote);
  const request = useRef(0);
  const live = session.status === "LIVE";
  const inRoom = session.members.filter((member) => member.presence === "IN_ROOM");
  function stop() {
    request.current++;
    if (video.current) video.current.srcObject = null;
    Object.values(tracks.current).forEach((track) => track.stop());
    tracks.current = {};
  }
  useEffect(() => {
    function hide() {
      stop();
      setLabels({ audio: "", video: "" });
    }
    window.addEventListener("pagehide", hide);
    return () => {
      window.removeEventListener("pagehide", hide);
      stop();
    };
  }, []);
  async function choose(kind: Device, id: string) {
    setError("");
    if (kind !== "speaker" && tracks.current[kind]) {
      await toggle(kind, id);
    } else {
      setSelected((prev) => ({ ...prev, [kind]: id }));
    }
  }
  async function toggle(kind: Input, replacement?: string) {
    setError("");
    const track = tracks.current[kind];
    if (track && replacement === undefined) {
      track.stop();
      if (kind === "video" && video.current) video.current.srcObject = null;
      delete tracks.current[kind];
      setLabels((prev) => ({ ...prev, [kind]: "" }));
      return;
    }
    const id = replacement ?? selected[kind];
    const ticket = ++request.current;
    setBusy(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        [kind]: id ? { deviceId: { exact: id } } : true,
      });
      const input = stream.getTracks()[0];
      if (!video.current || ticket !== request.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      track?.stop();
      tracks.current[kind] = input;
      setSelected((prev) => ({ ...prev, [kind]: id }));
      void refresh();
      if (kind === "video") video.current.srcObject = stream;
      setLabels((prev) => ({ ...prev, [kind]: input.label || "Default" }));
      input.onended = () => {
        if (tracks.current[kind] !== input) return;
        delete tracks.current[kind];
        if (kind === "video" && video.current) video.current.srcObject = null;
        void refresh();
        setLabels((prev) => ({ ...prev, [kind]: "" }));
      };
    } catch (cause) {
      setError(
        cause instanceof DOMException && cause.name === "NotAllowedError"
          ? `${kind === "audio" ? "Microphone" : "Camera"} access denied.`
          : "Device unavailable. Join with it off.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function join() {
    if (busy || admitting.current) return;
    admitting.current = true;
    setError("");
    setJoining(true);
    setBusy(true);
    const devices = { audio: !!tracks.current.audio, video: !!tracks.current.video, selected };
    stop();
    setLabels({ audio: "", video: "" });
    try {
      await enter(devices);
    } catch (cause) {
      setError(cause instanceof TypeError || (cause instanceof Error && ["TimeoutError", "NetworkError"].includes(cause.name))
        ? "Connection interrupted. Check your network and try again."
        : cause instanceof Error ? cause.message : "Could not enter the meeting. Please retry.");
    } finally {
      admitting.current = false;
      setJoining(false);
      setBusy(false);
    }
  }
  async function testSound() {
    setError("");
    try {
      await playSpeakerTest(selected.speaker);
    } catch {
      setError("Speaker unavailable. Choose another output.");
    }
  }
  return (
    <div className="cx-waiting">
      <section aria-label="Consultation waiting room" className="cx-check" ref={ref}>
        <button className="cx-check__back" onClick={back}>
          <Icon name="arrow" size={16} />
          Back to consultation
        </button>
        <div className="cx-check__layout" data-ui-region="content">
          <div className="cx-check__preview-column" data-cx-enter>
          {remote ? (
            <div className="cx-check__preview">
              <div className="cx-check__stage">
                <svg className="cx-check__rings" viewBox="0 0 640 440" fill="none" aria-hidden="true">
                  <path stroke="var(--wait-amber)" strokeWidth="2" strokeDasharray="2 9" strokeLinecap="round"
                    d="M322 22C440 14 590 92 584 210S486 420 338 416S64 356 62 232S190 31 322 22Z" />
                  <path stroke="var(--wait-ring)"
                    d="M316 56C420 60 512 118 508 220S426 382 320 384S128 322 130 218S220 51 316 56Z" />
                </svg>
                <div className="cx-preview">
                  <video muted autoPlay playsInline hidden={!labels.video} ref={video} />
                  {joining && <span role="status">{live ? "Joining…" : "Starting…"}</span>}
                  {!joining && error && <span className="cx-check__error" role="alert">{error}</span>}
                  {!joining && !labels.video && !error && (
                    <div className="cx-preview__status">
                      <span>
                        <Icon name="user" size={44} />
                      </span>
                      <span>Your camera is off</span>
                    </div>
                  )}
                </div>
                {inRoom.slice(0, 3).map((member, index) => (
                  <span
                    className="cx-check__participant"
                    data-position={["left", "upper-right", "lower-right"][index]}
                    key={member.user_id}
                    role="img"
                    aria-label={`${member.display_name}, in room`}
                  >
                    <Icon name="user" size={18} />
                  </span>
                ))}
              </div>
              <div className="cx-check__media-controls" data-ui-region="toolbar">
                {(["audio", "video"] as const).map((kind) => (
                  <button
                    key={kind}
                    className="cx-check__toggle"
                    disabled={busy}
                    aria-pressed={!!labels[kind]}
                    aria-label={
                      kind === "audio"
                        ? labels.audio
                          ? "Mute microphone"
                          : "Unmute microphone"
                        : labels.video
                          ? "Stop camera"
                          : "Start camera"
                    }
                    onClick={() => void toggle(kind)}
                  >
                    <Icon name={kind === "audio" ? "mic" : "camera"} />
                  </button>
                ))}
                {(live || chair) && (
                  <button
                    className="primary-button cx-check__join"
                    disabled={busy || missing.length > 0}
                    onClick={() => void join()}
                  >
                    {joining ? (live ? "Joining…" : "Starting…") : live ? "Join meeting" : "Start meeting"}
                  </button>
                )}
              </div>
              <p className="cx-check__privacy">Enabled devices will be shared when you join.</p>
            </div>
          ) : (
            <div className="cx-preview cx-preview--in-person">
              <h2>In person</h2>
              <p>{session.venue}</p>
            </div>
          )}
          </div>
          <div className="cx-check__details" data-cx-enter data-ui-region="detail-panel">
          <div className="cx-check__session">
            <h1>{live ? "Ready to join?" : chair ? "Ready to start?" : "Waiting for the chair"}</h1>
            <ul className="cx-check__session-meta">
              <li>Topic: {session.trigger_reason}</li>
              <li>Study: {session.study_id}</li>
            </ul>
            {!remote && (live || chair) && (
              <button
                className="primary-button cx-check__join"
                disabled={busy}
                onClick={() => void join()}
              >
                {joining ? (live ? "Joining…" : "Starting…") : live ? "Join meeting" : "Start meeting"}
              </button>
            )}
            {!remote && error && <p className="cx-check__error" role="alert">{error}</p>}
          </div>
          <div className="cx-check__disclosures">
            <details open className="cx-check__participants">
              <summary>
                Participants
                <span className="cx-check__count">{inRoom.length} in room</span>
                <Icon name="chevron" size={16} />
              </summary>
              <div className="cx-check__disclosure-content">
                  <ul>
                    {session.members.map((member) => (
                      <li key={member.user_id} data-present={member.presence === "IN_ROOM"}>
                        <span>{member.display_name}</span>
                        <small>
                          {member.role_in_session}
                          {member.presence === "IN_ROOM" && <strong>In room</strong>}
                        </small>
                      </li>
                    ))}
                    {session.external?.map((participant) => (
                      <li key={participant.id}>
                        <span>{participant.name}</span>
                        <small>{participant.unit}</small>
                      </li>
                    ))}
                  </ul>
              </div>
            </details>
            {remote && (
              <details open>
                <summary>
                  Audio and video settings
                  <Icon name="chevron" size={16} />
                </summary>
                <div className="cx-check__disclosure-content">
                  {deviceRows.map(([key, name, kind]) => (
                    <label key={key}>
                      {name}
                      <select
                        aria-label={name}
                        disabled={busy || (key === "speaker" && !canRouteSound)}
                        value={selected[key]}
                        onChange={(event) => void choose(key, event.target.value)}
                      >
                        <option value="">System default</option>
                        {missing.some(([item]) => item === key) && (
                          <option disabled value={selected[key]}>Disconnected</option>
                        )}
                        {options(kind).map(({ deviceId, label }, index) => (
                          <option key={deviceId} value={deviceId}>{label || name + " " + (index + 1)}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                  {hidden && <small>Turn on the microphone or camera to allow access and see device names.</small>}
                  {!canRouteSound && <small>This browser uses the system speaker.</small>}
                  {missing.length > 0 && (
                    <p role="alert">Disconnected: {missing.map(([, name]) => name).join(", ")}. Choose another device to join.</p>
                  )}
                  <button className="ghost-button cx-check__test-sound" onClick={testSound}>
                    Test speaker
                  </button>
                </div>
              </details>
            )}
            <details open>
              <summary>
                Session details
                <Icon name="chevron" size={16} />
              </summary>
              <div className="cx-check__disclosure-content">
                <dl className="cx-check__session-facts">
                  {[
                    ["Consultation", session.id],
                    [
                      "Requester",
                      session.members.find(
                        (member) =>
                          member.user_id === session.requested_by_id ||
                          member.role_in_session === "Requester",
                      )?.display_name || "—",
                    ],
                    ["Created", stamp(session.created_at)],
                    ["Scheduled", stamp(session.scheduled_at)],
                    ["Actual start", stamp(session.started_at)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </details>
          </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export function Summary({
  study,
  session,
  notes,
  close,
  review,
  sign,
  initials,
  navigate,
}: Navigation & {
  study?: ApiStudyRecord;
  session: Consultationession;
  notes: string;
  close: () => void;
  review?: () => void;
  sign?: () => void;
}) {
  const ref = useEntrance();
  const [exportFailed, setExportFailed] = useState(false);
  const record = session.conclusion || notes;
  const parts = record.split(/^(Findings|Impression|Action items|Recommendation):[ \t]*/im);
  const conclusion = parts[0];
  const outlineVotes = (session.opinions ?? []).flatMap(o => o.choice ? [o.choice] : []);
  const legacyVotes = session.members.flatMap(m => m.agreement_with_ai ? [m.agreement_with_ai] : []);
  const votes = outlineVotes.length ? outlineVotes : legacyVotes;
  const choices = [...new Set(votes)].sort(
    (a, b) => votes.filter(v => v === b).length - votes.filter(v => v === a).length,
  );
  const minutes =
    session.started_at && session.ended_at
      ? Math.round((Date.parse(session.ended_at) - Date.parse(session.started_at)) / 60000)
      : null;
  const attended = session.attendance?.length
    ? new Set(session.attendance.map((person) => person.username)).size
    : session.members.filter((m) => m.joined_at || m.presence === "IN_ROOM").length;
  return (
    <div className="cx-page">
      <TopBar navigate={navigate} close={close} />
      <section ref={ref} className="cx-summary">
        <header data-cx-enter>
          <div>
            <h1>
              {session.status === "AWAITING_CONCLUSION"
                ? "Awaiting conclusion"
                : "Consultation minutes"}
            </h1>
            <p>
              {session.id} · {session.study_id} · {study?.patient || session.case_summary?.patient} · {attended} attended
              {minutes != null && Number.isFinite(minutes) && `, ${minutes} min`}
            </p>
            {sign && <strong className="cx-draft-status">Draft, edit before signing</strong>}
          </div>
          <div className="cx-buttons">
            <button
              className="secondary-button"
              onClick={() => {
                try {
                  setExportFailed(false);
                  window.print();
                } catch {
                  setExportFailed(true);
                }
              }}
            >
              <Icon name="download" />
              Export PDF
            </button>
            {sign && (
              <button className="primary-button" onClick={sign}>
                Finalize consensus
              </button>
            )}
          </div>
          {exportFailed && (
            <p role="alert">Could not open the print dialog. Try Export PDF again.</p>
          )}
        </header>
        <article data-cx-enter className="cx-record">
          <h2>
            {session.status === "AWAITING_CONCLUSION" ? "Conclusion pending" : "Final conclusion"}
          </h2>
          {(conclusion || !record) && <p>{conclusion || "No conclusion recorded."}</p>}
          {parts.map((title, i) =>
            i % 2 && parts[i + 1]?.trim() ? (
              <div key={i}>
                <h3>{title}</h3>
                {title.toLowerCase() === "action items" ? (
                  parts[i + 1]
                    .split("\n")
                    .filter(Boolean)
                    .map((item, j) => <p key={j}>{item}</p>)
                ) : (
                  <p>{parts[i + 1].trim()}</p>
                )}
              </div>
            ) : null,
          )}
          {session.signed_at && (
            <p>
              Finalized by {session.signed_by} · {stamp(session.signed_at)}
            </p>
          )}
          <h3>Case summary</h3>
          <p>{session.trigger_reason}</p>
          <Facts s={session} study={study} />
          {(sign || review) && (
            <footer className="cx-buttons">
              {sign && (
                <button className="secondary-button" onClick={sign}>
                  <Icon name="edit" />
                  Edit
                </button>
              )}
              {review && (
                <button className="secondary-button" onClick={review}>
                  <Icon name="brain" />
                  Review MRI
                </button>
              )}
            </footer>
          )}
        </article>
        <div className="cx-minutes-panel">
          <article data-cx-enter>
            <h2>
              {outlineVotes.length || !legacyVotes.length ? "Outline opinions" : legacyVotes.some(v => /Recommend|Defer/.test(v))
                ? "Panel vote"
                : "Mask assessment"}
              , {votes.length} of {session.members.length} voted
            </h2>
            {choices.map((choice) => {
              const count = votes.filter(v => v === choice).length;
              return (
                <div key={choice}>
                  {agreementLabel(choice)}{" "}
                  <span style={{ float: "right" }}>
                    {count} of {votes.length} ({Math.round((count / votes.length) * 100)}%)
                  </span>
                  <progress aria-label={choice} value={count} max={votes.length} />
                </div>
              );
            })}
          </article>
          <article data-cx-enter>
            <Review s={session} />
          </article>
        </div>
      </section>
    </div>
  );
}
