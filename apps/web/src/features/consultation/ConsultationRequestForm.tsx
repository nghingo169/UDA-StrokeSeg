import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  createConsultation,
  WorkspaceApiError,
  writePrivateDraft,
} from "../../services/workspaceApi";
import type { Consultationession } from "../../types/consultation.types";
import { Icon } from "../shared/WorkspacePrimitives";
import "./consultation-request.css";

const URGENCIES = ["Critical", "Priority", "Routine"] as const;
export type RequestUrgency = (typeof URGENCIES)[number];
export type ExistingConsultation = {
  studyId: string;
  session?: Consultationession;
};

const REASON_OPTIONS = [
  "Acute complex MCA stroke",
  "Clinical-imaging mismatch",
  "Hemorrhagic transformation risk",
  "Borderline thrombectomy window",
  "Other",
] as const;

export type StudyCaseOption = {
  id: string;
  patient?: string | null;
  volume?: number | null;
  territory?: string | null;
  measurement_available?: boolean | null;
};

export function formatStudyCaseLabel(study: StudyCaseOption) {
  return [study.id, study.patient?.trim()].filter(Boolean).join(" · ");
}

function formatStudyMeta(study: StudyCaseOption) {
  const parts = [
    typeof study.volume === "number" && study.measurement_available !== false
      ? `${study.volume} mL`
      : "",
    study.territory && study.territory !== "-" ? study.territory : "",
  ].filter(Boolean);
  return parts.join(", ");
}

export function StudyCaseField({
  studies,
  value,
  onChange,
  busy = false,
  invalid = false,
  loading = false,
  error = false,
  onRetry,
}: {
  studies: StudyCaseOption[];
  value: string;
  onChange: (studyId: string) => void;
  busy?: boolean;
  invalid?: boolean;
  loading?: boolean;
  error?: boolean | string;
  onRetry?: () => void;
}) {
  const listboxId = useId();
  const noteId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(false);

  const selected = useMemo(
    () => studies.find((item) => item.id === value),
    [studies, value],
  );
  const selectedLabel = selected ? formatStudyCaseLabel(selected) : value;
  const locked = studies.length <= 1 && Boolean(value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return studies;
    return studies.filter(
      (item) =>
        item.id.toLowerCase().includes(q) ||
        (item.patient ?? "").toLowerCase().includes(q),
    );
  }, [studies, query]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setEditing(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  const showNote = invalid || !studies.length;

  return (
    <div className="cx-req-field" ref={wrapRef}>
      <span>Study / case</span>
      <div className="cx-req-study-wrap">
        <div className="cx-req-study-input">
          <Icon name="search" size={16} />
          <input
            type="text"
            role={locked ? undefined : "combobox"}
            aria-expanded={locked ? undefined : open}
            aria-controls={locked ? undefined : listboxId}
            aria-autocomplete={locked ? undefined : "list"}
            aria-invalid={invalid}
            aria-describedby={showNote ? noteId : undefined}
            readOnly={locked}
            disabled={busy || (!studies.length && !value)}
            placeholder={
              loading
                ? "Loading studies…"
                : !studies.length && !value
                  ? "No studies available"
                  : "Search study ID or patient"
            }
            value={editing ? query : selectedLabel}
            onFocus={() => {
              if (locked || busy) return;
              setEditing(true);
              setQuery("");
              setOpen(true);
            }}
            onClick={() => {
              if (locked || busy) return;
              setOpen(true);
            }}
            onChange={(event) => {
              setEditing(true);
              setQuery(event.target.value);
              setOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setOpen(false);
                setEditing(false);
                setQuery("");
              } else if (event.key === "Enter" && open && filtered.length > 0) {
                event.preventDefault();
                onChange(filtered[0].id);
                setOpen(false);
                setEditing(false);
                setQuery("");
              }
            }}
          />
        </div>
        {!locked && open && studies.length > 0 && (
          <div id={listboxId} role="listbox" className="cx-req-study-list" aria-label="Studies">
            {filtered.length === 0 ? (
              <div className="cx-req-study-note">No matching studies.</div>
            ) : (
              filtered.map((study) => {
                const meta = formatStudyMeta(study);
                return (
                  <button
                    key={study.id}
                    type="button"
                    role="option"
                    aria-selected={study.id === value}
                    className="cx-req-study-option"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      onChange(study.id);
                      setOpen(false);
                      setEditing(false);
                      setQuery("");
                    }}
                  >
                    <span>{formatStudyCaseLabel(study)}</span>
                    {meta && <span className="cx-req-study-meta">{meta}</span>}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
      {showNote && (
        <p id={noteId} className="cx-req-study-note" role={invalid ? "alert" : "status"}>
          {loading
            ? "Loading studies…"
            : !studies.length
              ? "No studies available."
              : "Select a study to request a consultation."}
        </p>
      )}
      {error && (
        <p className="cx-req-error" role="alert">
          {typeof error === "string" ? `Could not load studies: ${error}` : "Couldn’t load all studies."}{" "}
          {onRetry && (
            <button type="button" onClick={onRetry}>
              Retry
            </button>
          )}
        </p>
      )}
    </div>
  );
}

type Props = {
  studyId: string;
  emergencyEligible?: boolean;
  defaultUrgency?: RequestUrgency;
  variant?: "lobby" | "dialog";
  onCancel?: () => void;
  studyField?: (busy: boolean, invalid: boolean) => ReactNode;
  notify?: (message: string) => void;
  onExisting?: (existing: ExistingConsultation) => void;
  onCreated: (session: Consultationession) => void | Promise<void>;
};

export function ConsultationRequestForm(props: Props) {
  return <StudyRequestForm key={props.studyId} {...props} />;
}

function StudyRequestForm({
  studyId,
  emergencyEligible,
  defaultUrgency,
  studyField,
  onCancel,
  notify,
  onExisting,
  onCreated,
}: Props) {
  const [urgency, setUrgency] = useState<"Routine" | "Priority">(
    defaultUrgency === "Priority" || defaultUrgency === "Critical" ? "Priority" : "Routine",
  );
  const [reason, setReason] = useState<string>(REASON_OPTIONS[0]);
  const [takeChair, setTakeChair] = useState(Boolean(emergencyEligible));
  const [method, setMethod] = useState<"In person" | "Remote">("Remote");
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [failure, setFailure] = useState("");
  const submitting = useRef(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current || !urgency) return;
    if (!studyId) {
      setInvalid(true);
      event.currentTarget.querySelector<HTMLElement>('input[role="combobox"], select')?.focus();
      return;
    }
    const data = new FormData(event.currentTarget);
    const field = (name: string) => String(data.get(name) ?? "").trim();
    const venue = field("venue") || (method === "Remote" ? "Provided by the system" : "");
    if (!field("issues") || !venue || !field("schedule")) {
      setFailure("Enter the issues to discuss, meeting details, and scheduled time.");
      return;
    }
    setFailure("");
    submitting.current = true;
    setBusy(true);
    try {
      const created = await createConsultation({
        study_id: studyId,
        issues: field("issues"),
        consultation_form: field("form"),
        meeting_method: method,
        venue,
        scheduled_at: new Date(field("schedule").replace(" ", "T")).toISOString(),
        take_chair: !!emergencyEligible && data.has("chair"),
        trigger_reason: [urgency, reason, field("optionalNote")]
          .filter(Boolean)
          .join(". "),
      });
      if (!created) throw new Error("API offline");

      void writePrivateDraft(`${studyId}:consultation-request`, "").catch(() =>
        notify?.("Could not clear private draft."),
      );
      if (created.reopened && onExisting) {
        onExisting({ studyId, session: created });
        return;
      }
      await onCreated(created);
    } catch (error) {
      if (error instanceof WorkspaceApiError && error.status === 409 && onExisting) {
        onExisting({ studyId });
        return;
      }
      const message = error instanceof Error ? error.message : "Request failed";
      if (onCancel) setFailure(message);
      else notify?.(message);
    } finally {
      setBusy(false);
      submitting.current = false;
    }
  };

  const fields = (
    <div className="cx-request-fields">
      {studyField?.(busy, invalid && !studyId)}

      <div className="cx-req-pair">
        <label className="cx-req-field">
          <span>Reason for consultation</span>
          <select
            name="reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            disabled={busy}
          >
            {REASON_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="cx-req-field">
          <span>Consultation form</span>
          <select name="form" defaultValue="Inter-department" disabled={busy}>
            {["Inter-department", "Hospital-wide", "Inter-hospital", "Other"].map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="cx-req-field">
        <span>Issues to discuss</span>
        <textarea
          name="issues"
          rows={2}
          required
          maxLength={3000}
          placeholder="Treatment options and timing"
          disabled={busy}
        />
      </label>

      <div className="cx-req-pair">
        <fieldset className="cx-req-field">
          <legend>Meeting method</legend>
          <div className="cx-req-pills" role="group" aria-label="Meeting method">
            {(["In person", "Remote"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={method === option}
                disabled={busy}
                onClick={() => setMethod(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </fieldset>

        <label className="cx-req-field">
          <span>{method === "Remote" ? "Meeting link" : "Location"}</span>
          <input
            key={method}
            name="venue"
            maxLength={500}
            required={method === "In person"}
            placeholder={method === "Remote" ? "Provided by the system" : "Room or department location"}
            disabled={busy}
          />
        </label>
      </div>

      <div className="cx-req-pair">
        <label className="cx-req-field">
          <span>Scheduled date &amp; time</span>
          <input type="datetime-local" name="schedule" required disabled={busy} />
        </label>

        <fieldset className="cx-req-field">
          <legend>Urgency</legend>
          <div className="cx-req-pills" role="group" aria-label="Urgency">
            {(["Routine", "Priority"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={urgency === option}
                disabled={busy}
                onClick={() => setUrgency(option)}
              >
                {option === "Priority" ? "Urgent" : "Routine"}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <label className="cx-req-field">
        <span>Additional note (optional)</span>
        <textarea name="optionalNote" rows={2} maxLength={500} disabled={busy} />
      </label>

      {emergencyEligible && (
        <label className={`cx-req-chair-card${takeChair ? " active" : ""}`}>
          <input
            type="checkbox"
            name="chair"
            checked={takeChair}
            onChange={(event) => setTakeChair(event.target.checked)}
            disabled={busy}
          />
          <span className="cx-req-chair-check" aria-hidden="true">
            {takeChair && <Icon name="check" size={14} />}
          </span>
          <span className="cx-req-chair-copy">
            <strong>Take chair for this emergency consultation</strong>
            <span>Available because you are requesting a Critical case.</span>
          </span>
        </label>
      )}

      <p className="cx-req-helper">
        {emergencyEligible && takeChair
          ? "You will chair this consultation. Invite clinicians after submitting."
          : "The Head of Department will assign a chair and initial participants before the consultation can go live."}
      </p>

      {failure && (
        <p className="cx-req-error" role="alert">
          {failure}
        </p>
      )}

      {!onCancel && busy && (
        <p className="cx-req-helper" role="status">
          Creating room…
        </p>
      )}
    </div>
  );

  return (
    <form className="cx-request-form" onSubmit={submit}>
      {fields}
      <div className="desk-footer cx-req-footer">
        {onCancel && (
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" disabled={busy || !urgency || !studyId}>
          {busy ? "Sending…" : "Send request"}
        </button>
      </div>
    </form>
  );
}
