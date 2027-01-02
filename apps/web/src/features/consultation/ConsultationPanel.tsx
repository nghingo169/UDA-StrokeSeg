import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  invitationCandidates,
  inviteConsultationMember,
  panelEntry,
} from "../../services/workspaceApi";
import type {
  Consultationession as Session,
  ConsultationMember,
  MeetingDevices,
} from "../../types/consultation.types";
import type { ApiStudyRecord } from "../../hooks/useStudies";
import { Icon } from "../shared/WorkspacePrimitives";
import "./panel.css";
import "./chair-dialogs.css";
import "./invite-dialog.css";
import "./secretary-dialog.css";

import { Dialog } from "../shared/Dialog";
export { Dialog };
export const stamp = (value?: string | null) =>
  value && Number.isFinite(Date.parse(value))
    ? new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })
    : "—";
export const panelRole = (s: Session, m: ConsultationMember) =>
  s.secretary_id && m.user_id === s.secretary_id ? "Secretary" : m.role_in_session;
export function Facts({ s, study }: { s: Session; study?: ApiStudyRecord }) {
  const c = { ...study, ...s.case_summary } as Record<string, string | number | null>;
  const fields = [
    ["Consultation", s.id],
    [
      "Requester",
      s.members.find((m) => m.user_id === s.requested_by_id || m.role_in_session === "Requester")
        ?.display_name,
    ],
    ["Created", stamp(s.created_at)],
    ["Scheduled", stamp(s.scheduled_at)],
    ["Actual start", stamp(s.started_at)],
    ["Actual end", stamp(s.ended_at)],
    ["Finalized", stamp(s.signed_at)],
    ["Form", s.consultation_form],
    ["Method", s.meeting_method],
    [s.meeting_method === "Remote" ? "Meeting room" : "Location", s.venue],
    ["Issues to discuss", s.issues],
    [
      "Patient",
      [c.patient || study?.patient, c.age || study?.age, c.sex || study?.sex]
        .filter(Boolean)
        .join(" · "),
    ],
    ["Admission", stamp(String(c.admission_time || ""))],
    ["Department", c.department],
    ["Room / bed", [c.room || "—", c.bed || "—"].join(" / ")],
    ["Diagnosis", c.diagnosis],
    ["Current condition", c.current_condition],
  ];
  return (
    <dl className="cx-session-facts">
      {fields.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Opinions({ s }: { s: Session }) {
  const total = s.opinions?.length || 0;
  return (
    <section className="cx-panel-record">
      <h3>Submitted opinions ({total})</h3>
      {s.opinions?.map((o) => (
        <article key={o.id}>
          <strong>
            {o.author} · {o.role}
          </strong>
          <small>{[o.unit, stamp(o.sent_at)].filter(Boolean).join(" · ")}</small>
          {o.recorded_by && <small>Recorded by {o.recorded_by}</small>}
          {o.choice && <strong>{o.choice}</strong>}
          {o.text && <p>{o.text}</p>}
        </article>
      ))}
      {!total && <small>No opinions submitted.</small>}
    </section>
  );
}
export function Review({ s }: { s: Session }) {
  const attendanceByUsername = new Map(
    (s.attendance || []).map((person) => [person.username, person.joined_at]),
  );
  return (
    <div className="cx-panel-record">
      <h3>Participants</h3>
      {s.members.map((m) => (
        <div key={m.user_id}>
          {m.display_name} · {panelRole(s, m)}
          <small>
            {[
              m.department,
              attendanceByUsername.has(m.username) || m.joined_at
                ? `Joined ${stamp(attendanceByUsername.get(m.username) || m.joined_at)}`
                : "Not recorded as attended",
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        </div>
      ))}
      {!s.secretary_id && <small>Secretary unassigned</small>}
      {!!s.external?.length && <h3>External participants</h3>}
      {s.external?.map((p) => (
        <div key={p.id}>
          {p.name} · {p.unit}
        </div>
      ))}
      <Opinions s={s} />
    </div>
  );
}
type Props = { s: Session; update: (session: Session) => void };
export function OpinionForm({ s, update }: Props) {
  const [target, setTarget] = useState(""),
    [text, setText] = useState(""),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  return (
    <form
      className="cx-panel-fields"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!text.trim()) {
          setMessage("Enter an opinion before submitting.");
          return;
        }
        setBusy(true);
        try {
          update(await panelEntry(s.id, { action: "opinion", target, text }));
          setText("");
          setTarget("");
          setMessage("Opinion submitted.");
        } catch (err) {
          setMessage((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >

        <label>
          Record opinion on behalf of
          <select required value={target} disabled={busy} onChange={(e) => setTarget(e.target.value)}>
            <option value="">Select external participant</option>
            {s.external?.map((p) => (
              <option value={p.id} key={p.id}>
                {p.name} · {p.unit}
              </option>
            ))}
          </select>
        </label>
      <textarea
        aria-label="Clinical opinion"
        placeholder="Enter your clinical assessment"
        rows={5}
        maxLength={5000}
        disabled={busy}
        value={text}
        onChange={(e) => {
          setMessage("");
          setText(e.target.value);
        }}
      />
      <small>Shared with members and included in the minutes.</small>
      <button className="primary-button" disabled={busy}>
        {busy ? "Submitting…" : "Submit opinion"}
      </button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
export function Invite({ s, update, close }: Props & { close: () => void }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof invitationCandidates>>>(),
    [q, search] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    invitationCandidates(s.id)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [s.id]);
  const roleLabels: Record<string, string> = {
    physician: "Stroke physician",
    radiologist: "Radiologist",
    hod: "Head of Department",
    it: "IT",
  };
  const query = q.trim().toLowerCase();
  const candidates = data?.clinicians
    .map((c) => ({
      ...c,
      department: (c as { department?: string | null }).department || (c.role ? roleLabels[c.role] || c.role : ""),
    }))
    .filter((c) => `${c.display_name} ${c.department}`.toLowerCase().includes(query));
  return (
    <Dialog title="Invite clinician" close={close}>
      <div className="cx-invite-dialog">
        <div className="cx-invite-search">
          <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="7" cy="7" r="4.5" />
            <path d="m10.5 10.5 3 3" />
          </svg>
          <input
            type="search"
            className="cx-invite-query"
            placeholder="Search doctor by name or department"
            aria-label="Search doctor by name or department"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        <div className="cx-invite-list">
          {!data && !error && <p>Loading clinicians…</p>}
          {candidates?.length === 0 && <p>No available clinicians.</p>}
          {candidates?.map((c) => {
            const member = s.members.some((m) => m.user_id === c.id);
            const invited = !member && !!s.invited?.some((m) => m.user_id === c.id);
            const added = member || invited;
            const blocked = !added && !data?.signed && c.role === "physician";
            const checked = !added && ids.includes(c.id);
            const status = added ? "Added" : blocked ? "Not available" : checked ? "Selected" : "Select";
            const note = invited ? " · already invited" : member ? " · already a member" : "";
            const letters = c.display_name.trim().replace(/^Dr\.?\s+/i, "").split(/\s+/).slice(0, 3)
              .map((part) => part[0]).join("").toUpperCase();
            return (
              <label key={c.id} className="cx-invite-row">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={busy || added || blocked}
                  onChange={(e) =>
                    setIds(e.target.checked ? [...ids, c.id] : ids.filter((id) => id !== c.id))
                  }
                />
                <span className="cx-invite-avatar" aria-hidden="true">{letters}</span>
                <span className="cx-invite-name">
                  <strong>{c.display_name}</strong>
                  <small>{c.department}{note}</small>
                </span>
                <span className="cx-invite-status" data-status={status}>{status}</span>
              </label>
            );
          })}
        </div>
        {data && !data.signed && (
          <p className="cx-chair-warning">
            Stroke physicians can only be invited once the case report is signed. This case is not
            signed yet.
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="cx-panel-buttons">
          <button type="button" disabled={busy} onClick={close}>
            Cancel
          </button>
          <button
            type="button"
            className="primary-button"
            disabled={!ids.length || busy}
            onClick={async () => {
              setBusy(true);
              try {
                for (const id of ids) {
                  update(await inviteConsultationMember(s.id, id));
                  setIds((prev) => prev.filter((x) => x !== id));
                }
                close();
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Sending…" : "Send invitation"}
          </button>
        </div>
        <button type="button" className="cx-invite-close" aria-label="Close" disabled={busy} onClick={close}>
          <Icon name="x" size={16} />
        </button>
      </div>
    </Dialog>
  );
}
function PersonName({ name, initials, unit, raised }: {
  name: string;
  initials?: string;
  unit?: string | null;
  raised?: boolean;
}) {
  const letters = initials || name.trim().replace(/^Dr\.?\s+/i, "").split(/\s+/).slice(0, 3)
    .map((part) => part[0]).join("").toUpperCase();
  return (
    <div className="meeting-person">
      <span className="meeting-avatar" aria-hidden="true">{letters.slice(0, 3)}</span>
      <div>
        <strong>{name}</strong>
        {unit && <small>{unit}</small>}
        {raised && <small className="meeting-hand">Hand raised</small>}
      </div>
    </div>
  );
}

export function People({
  s,
  update,
  chair,
  hands,
  devices,
  dialogHost,
}: Props & { chair: boolean; hands: Record<string, boolean>; devices: MeetingDevices; dialogHost: HTMLElement | null }) {
  const [dialog, show] = useState(""),
    [busy, lock] = useState(false),
    [error, fail] = useState("");
  const [secretary, chooseSecretary] = useState("");
  const meetingRole = (member: ConsultationMember) => {
    const role = panelRole(s, member);
    return role === "Requester" ? "Member" : role;
  };
  const secretaryCandidates = s.members.filter((member) => meetingRole(member) === "Member");
  const inMeeting = s.members.filter((m) => m.presence === "IN_ROOM");
  const invited = (s.invited || []).filter((invite) => !inMeeting.some((m) => m.user_id === invite.user_id));
  const invitedIds = new Set(invited.map((invite) => invite.user_id));
  const notInMeeting = s.members.filter(
    (m) => m.presence !== "IN_ROOM" && !invitedIds.has(m.user_id),
  );
  const peopleCount = inMeeting.length + notInMeeting.length + invited.length + (s.external?.length || 0);
  async function save(body: Parameters<typeof panelEntry>[1]) {
    lock(true);
    fail("");
    try {
      update(await panelEntry(s.id, body));
      show("");
    } catch (e) {
      fail((e as Error).message);
    } finally {
      lock(false);
    }
  }
  const memberRow = (m: ConsultationMember) => {
    const role = meetingRole(m);
    const present = m.presence === "IN_ROOM";
    const media = devices.get(m.username);
    return (
      <li key={m.user_id}>
        <PersonName name={m.display_name} initials={m.initials} unit={m.department} raised={hands[m.username]} />
        <span className="meeting-role" data-role={role}>{role === "Chair" ? "Chairman" : role}</span>
        {!present ? (
          <small>{m.presence === "IN_LOBBY" ? "In lobby" : "Not in room"}</small>
        ) : chair && role === "Member" ? (
          <button disabled={busy} onClick={() => {
            chooseSecretary(m.user_id);
            show("secretary");
          }}>
            Assign as secretary
          </button>
        ) : media && (
          <span className="meeting-devices">
            {(["mic", "camera"] as const).map((kind) => {
              const label = (kind === "mic" ? "Microphone" : "Camera") + (media[kind] ? " on" : " off");
              return (
                <span key={kind} role="img" aria-label={label} title={label} data-on={media[kind]}>
                  <Icon name={kind} size={16} />
                </span>
              );
            })}
          </span>
        )}
      </li>
    );
  };
  return (
    <div className="meeting-roster">
      <header>
        <h2>People ({peopleCount})</h2>
        {chair && <button onClick={() => show("invite")}>+ Invite</button>}
      </header>
      <section>
        <h3>In meeting ({inMeeting.length})</h3>
        <ul>{inMeeting.map(memberRow)}</ul>
      </section>
      {notInMeeting.length > 0 && (
        <section>
          <h3>Not in meeting ({notInMeeting.length})</h3>
          <ul>{notInMeeting.map(memberRow)}</ul>
        </section>
      )}
      <section>
        <h3>Invited ({invited.length})</h3>
        <ul>
          {invited.map((m) => (
            <li key={m.user_id}>
              <PersonName name={m.display_name} unit={m.department} />
              <span className="meeting-role" data-role="Pending">Pending</span>
              {chair && (
                <button disabled={busy} onClick={() => save({ action: "withdraw", target: m.user_id })}>
                  Withdraw
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>External participants ({s.external?.length || 0})</h3>
        <ul>
          {s.external?.map((person) => (
            <li key={person.id}>
              <PersonName name={person.name} unit={person.unit} />
              <span className="meeting-role">External</span>
            </li>
          ))}
        </ul>
      </section>
      {chair && (
        <div className="meeting-invites">
          <button onClick={() => show("external")}>Add external participant</button>
        </div>
      )}
      {error && !dialog && <p role="alert">{error}</p>}
      {chair && dialogHost && dialog === "invite" && createPortal(
        <Invite s={s} update={update} close={() => show("")} />, dialogHost
      )}
      {chair && dialogHost && dialog === "secretary" && createPortal(
        <Dialog title="Assign as secretary" close={() => show("")}>
          <div className="cx-secretary">
            <button
              type="button"
              className="cx-secretary-close"
              aria-label="Close"
              disabled={busy}
              onClick={() => show("")}
            >
              <Icon name="x" size={16} />
            </button>
            <p>
              {s.members.find((m) => m.user_id === secretary)?.display_name} will record opinions on
              behalf of external participants.
            </p>
            <p className="cx-secretary-note">
              Each session has one secretary.
              {s.secretary_id &&
                s.secretary_id !== secretary &&
                ` ${s.members.find((m) => m.user_id === s.secretary_id)?.display_name || "The current secretary"} becomes a member.`}
            </p>
            {error && <p role="alert">{error}</p>}
            <div className="cx-panel-buttons">
              <button type="button" disabled={busy} onClick={() => show("")}>
                Cancel
              </button>
              <button
                type="button"
                className="primary-button"
                disabled={busy || !secretaryCandidates.some((m) => m.user_id === secretary)}
                onClick={() => save({ action: "secretary", target: secretary })}
              >
                {busy ? "Assigning…" : "Assign secretary"}
              </button>
            </div>
          </div>
        </Dialog>,
        dialogHost
      )}
      {chair && dialogHost && dialog === "external" && createPortal(
        <Dialog title="Add external participant" close={() => show("")}>
          <form
            className="cx-panel-fields"
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              void save({
                action: "external",
                text: String(d.get("name")),
                organization: String(d.get("unit")),
              });
            }}
          >
            <label className="cx-dialog-field">
              Full name
              <input type="text" name="name" required maxLength={150} />
            </label>
            <label className="cx-dialog-field">
              Organization
              <input type="text" name="unit" required maxLength={200} />
            </label>
            <small>Recorded in the minutes only. No system or MRI access.</small>
            {error && <p role="alert">{error}</p>}
            <div className="cx-panel-buttons">
              <button type="button" onClick={() => show("")}>
                Cancel
              </button>
              <button disabled={busy} className="primary-button">
                Add participant
              </button>
            </div>
          </form>
        </Dialog>,
        dialogHost
      )}
    </div>
  );
}