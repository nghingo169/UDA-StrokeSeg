import { useRef, useState } from "react";
import { useFocusTrap } from "../../hooks/useFocusTrap";

type Props = {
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

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="presentation" onClick={() => !busy && onClose()}>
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
        <h2 id="consensus-finalize-title">Sign the consultation conclusion</h2>
        <p>Signing releases the consultation conclusion to the chart.</p>
        <label>
          Conclusion
          <textarea
            value={notes}
            onChange={(event) => onNotesChange(event.target.value)}
            rows={5}
            placeholder="Record the panel conclusion for the electronic chart…"
          />
        </label>
        <label>
          Current password
          <input
            type="password"
            value={password}
            autoComplete="current-password"
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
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
                setError(err instanceof Error ? err.message : "Could not sign the consultation conclusion. Try again.");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Signing…" : "Sign conclusion"}
          </button>
        </div>
      </div>
    </div>
  );
}
