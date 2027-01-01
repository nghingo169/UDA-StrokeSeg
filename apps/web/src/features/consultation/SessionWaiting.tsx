import type { ApiStudyRecord } from "../../hooks/useStudies";
import type { Consultationession as Session } from "../../types/consultation.types";
import { stamp } from "./ConsultationPanel";
import "./session-waiting.css";

type Props = { s: Session; study?: ApiStudyRecord; onBack: () => void };
type Row = [string, string | null | undefined];

const STEPS = ["Requested", "Chair assigned", "Live", "Consensus"];

function Card({ title, rows }: { title: string; rows: Row[] }) {
  const filled = rows.filter(([, value]) => value);
  const missing = rows.filter(([, value]) => !value).map(([label]) => label);
  return (
    <section className="sw-card">
      <h2>{title}</h2>
      <dl>
        {filled.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {!!missing.length && <p className="sw-missing">Not recorded: {missing.join(", ")}</p>}
    </section>
  );
}

/** Read-only view of a request that is still waiting for a chair. */
export function SessionWaiting({ s, study, onBack }: Props) {
  const c = { ...study, ...s.case_summary } as Record<string, string | number | null | undefined>;
  const text = (key: string) => (c[key] ? String(c[key]) : null);
  const date = (value?: string | null) => (value ? stamp(value) : null);
  const match = s.trigger_reason?.match(/^(Critical|Priority|Routine)\.\s*/);
  const urgency = match ? (match[1] === "Priority" ? "Urgent" : match[1]) : null;
  const reason = s.trigger_reason?.slice(match?.[0].length || 0).trim();
  const requester = s.members.find(
    (m) => m.user_id === s.requested_by_id || m.role_in_session === "Requester",
  )?.display_name;
  const patient = [text("patient"), text("age"), text("sex")].filter(Boolean).join(" · ");
  const bed = text("room") || text("bed") ? `${text("room") || "—"} / ${text("bed") || "—"}` : null;

  return (
    <div className="session-waiting">
      <button type="button" className="sw-back" onClick={onBack}>
        ← Consultations
      </button>

      <header className="sw-head">
        <h1>Consultation {s.id}</h1>
        <span className="sw-chip" data-tone="waiting">
          Waiting for chair
        </span>
        {urgency && (
          <span className="sw-chip" data-tone={urgency.toLowerCase()}>
            {urgency}
          </span>
        )}
        <p>{[s.study_id, patient].filter(Boolean).join(" · ")}</p>
      </header>

      <ol className="sw-steps" aria-label="Session progress">
        {STEPS.map((step, index) => (
          <li
            key={step}
            data-state={index === 0 ? "done" : index === 1 ? "current" : "next"}
            aria-current={index === 1 ? "step" : undefined}
          >
            {step}
          </li>
        ))}
      </ol>

      <p className="sw-note" role="status">
        The Head of Department will assign a chair and initial participants before the consultation
        can go live.
      </p>

      <section className="sw-card">
        <h2>Issues to discuss</h2>
        <p className="sw-issues">{s.issues || "—"}</p>
        {reason && <p className="sw-missing">Reason: {reason}</p>}
      </section>

      <div className="sw-grid">
        <Card
          title="Session"
          rows={[
            ["Scheduled", date(s.scheduled_at)],
            ["Form", s.consultation_form],
            ["Method", s.meeting_method],
            [s.meeting_method === "Remote" ? "Meeting room" : "Location", s.venue],
            ["Requester", requester],
            ["Created", date(s.created_at)],
          ]}
        />
        <Card
          title="Patient"
          rows={[
            ["Patient", patient],
            ["Admission", date(text("admission_time"))],
            ["Department", text("department")],
            ["Room / bed", bed],
            ["Diagnosis", text("diagnosis")],
            ["Current condition", text("current_condition")],
          ]}
        />
      </div>
    </div>
  );
}