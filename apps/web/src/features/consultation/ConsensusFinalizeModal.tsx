import { Icon } from "../shared/WorkspacePrimitives";
import { useEntrance } from "./useEntrance";
import { useRef, useState } from "react";
import { useFocusTrap } from "../../hooks/useFocusTrap";

import { parseReport } from "./consensusTemplate.ts";
import "./chair-dialogs.css";
import type { Consultationession } from "../../types/consultation.types";
type Props = {
  session: Consultationession;
  open: boolean;
  notes: string;
  onNotesChange: (value: string) => void;
  onClose: () => void;
  onConfirm: (stepUpPassword: string) => Promise<void> | void;
  notify: (message: string) => void;
  draftKey: string;
};

export function ConsensusFinalizeModal({
  open,
  session,
  notes,
  onNotesChange,
  onClose,
  onConfirm,
}: Props) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(open, dialogRef);
  const external = session.external?.length || 0;
  const participants = session.members.length + external;
  const opinions = session.opinions?.length || 0;
  const assessments = (session.opinions ?? []).reduce<Record<string, number>>((counts, { choice }) => {
    if (choice) counts[choice] = (counts[choice] || 0) + 1;
    return counts;
  }, {});
  const order = ["agree", "partially", "disagree"];
  const rank = (label: string) => (order.indexOf(label) + 1 || order.length + 1);
  const assessmentSummary =
    Object.entries(assessments)
      .map(([response, count]) => [response.toLowerCase().replace(/^partially agree$/, "partially"), count] as const)
      .sort(([left], [right]) => rank(left) - rank(right))
      .map(([label, count]) => `${count} ${label}`)
      .join(" · ") || "None submitted";
  const report = parseReport(notes);
  const entrance = useEntrance<HTMLDivElement>(open);
  if (!open) return null;

  return (
    <div
      ref={entrance}
      className="modal-backdrop"
      role="presentation"
      onClick={() => !busy && onClose()}
    >
      <div
        className="modal-card consensus-finalize-modal"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="consensus-finalize-title"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !busy) onClose();
        }}
      >
        <header className="cx-chair-head">
          <h2 id="consensus-finalize-title">Finalize consensus</h2>
          <button type="button" aria-label="Close" onClick={onClose} disabled={busy}>
            ×
          </button>
        </header>
        <dl className="cx-finalize-stats">
          <div>
            <dt>Participants</dt>
            <dd>
              {participants}
              {external > 0 && ` · ${external} external`}
            </dd>
          </div>
          <div>
            <dt>Opinions submitted</dt>
            <dd>{opinions}</dd>
          </div>
          <div>
            <dt>Assessments</dt>
            <dd>{assessmentSummary}</dd>
          </div>
        </dl>
        {report ? (
          <dl className="cx-finalize-stats">
            <div>
              <dt>Agreed diagnosis</dt>
              <dd>{report.values.diagnosis}</dd>
            </div>
            <div>
              <dt>Agreed treatment decision</dt>
              <dd>{report.values.treatment}</dd>
            </div>
          </dl>
        ) : (
          <label>
            Conclusion
            <textarea
              disabled={busy}
              value={notes}
              onChange={(event) => onNotesChange(event.target.value)}
              rows={5}
              placeholder="Record the panel conclusion for the electronic chart…"
            />
          </label>
        )}
        <label className="cx-dialog-field">
          Confirm your identity
          <input
            type="password"
            disabled={busy}
            value={password}
            autoComplete="current-password"
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        <p className="cx-chair-warning">
          <strong>Once finalized, the consultation minutes become read-only.</strong>
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <button type="button" className="ghost-button" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className="primary-button"
            disabled={busy || !notes.trim() || !password}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                await onConfirm(password);
              } catch (err) {
                setError(
                  err instanceof Error
                    ? err.message
                    : "Could not sign the consultation conclusion. Try again.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Signing…" : "Confirm and finalize"}
          </button>
        </div>
      </div>
    </div>
  );
}