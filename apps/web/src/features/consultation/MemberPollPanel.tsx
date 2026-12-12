import type { AgreementWithAI, ConsultationMember } from "../../types/consultation.types";
import { ClinicalComposer } from "../shared/ClinicalComposer";

type Props = {
  members: ConsultationMember[];
  myAgreement: AgreementWithAI | "";
  myNote: string;
  disabled?: boolean;
  onAgreementChange: (value: AgreementWithAI) => void;
  onNoteChange: (value: string) => void;
  onSubmit: () => void;
  submitting?: boolean;
  notify: (message: string) => void;
  draftKey: string;
};

const MASK_OPTIONS: { value: AgreementWithAI; label: string }[] = [
  { value: "Agree with AI mask", label: "Agree with draft mask" },
  { value: "Adjust mask", label: "Adjust mask" },
  { value: "Need further review", label: "Need further review" },
  { value: "Abstain / insufficient context", label: "Abstain / insufficient context" },
];

const TREATMENT_OPTIONS: { value: AgreementWithAI; label: string }[] = [
  { value: "Recommend thrombectomy", label: "Recommend thrombectomy" },
  { value: "Recommend thrombolysis", label: "Recommend thrombolysis" },
  { value: "Defer / insufficient context", label: "Defer / insufficient context" },
];

const NOTE_REQUIRED = new Set<AgreementWithAI>(["Partial", "Disagree", "Adjust mask", "Need further review"]);

export function agreementLabel(value: string): string {
  if (value === "Agree with AI mask") return "Agree with draft mask";
  return value || "—";
}

export function MemberPollPanel({
  members,
  myAgreement,
  myNote,
  disabled = false,
  onAgreementChange,
  onNoteChange,
  onSubmit,
  submitting = false,
  notify,
  draftKey,
}: Props) {
  const noteRequired = myAgreement !== "" && NOTE_REQUIRED.has(myAgreement);
  const canSubmit =
    !disabled &&
    !!myAgreement &&
    (!noteRequired || myNote.trim().length > 0) &&
    !submitting;
  const submitted = members.filter((member) => member.agreement_with_ai).length;

  return (
    <div className="clinical-section member-poll-panel">
      <div className="section-title">
        <span>Panel poll</span>
        <em>Advisory</em>
      </div>
      <p className="review-note">
        One position is stored with the case. The chair confirms the conclusion. This vote does not sign the imaging report or order treatment.
      </p>
      <fieldset className="poll-group">
        <legend>Mask assessment</legend>
        <div className="disposition-options">
          {MASK_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={myAgreement === option.value ? "active" : ""}
              aria-pressed={myAgreement === option.value}
              disabled={disabled}
              onClick={() => onAgreementChange(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="poll-group">
        <legend>Treatment proposals</legend>
        <p className="review-note">Choosing one records that proposal instead of the mask assessment.</p>
        <div className="disposition-options">
          {TREATMENT_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={myAgreement === option.value ? "active" : ""}
              aria-pressed={myAgreement === option.value}
              disabled={disabled}
              onClick={() => onAgreementChange(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>
      {myAgreement && (
        <div className="rejection-reason disposition-note">
          <ClinicalComposer
            label="Note on this position"
            value={myNote}
            onChange={onNoteChange}
            disabled={disabled}
            notify={notify}
            draftKey={draftKey}
            syncStudyNote={false}
            chrome="minimal"
            placeholder="Why you took this position…"
            helper={noteRequired ? "A note is required for this position." : "Optional. Stored with the vote."}
            error={noteRequired && !myNote.trim() ? "Add a note before submitting this position." : undefined}
          />
        </div>
      )}
      <button type="button" className="primary-button" disabled={!canSubmit} onClick={onSubmit}>
        {submitting ? "Saving vote…" : "Submit vote"}
      </button>
      <p className="review-note">{submitted} / {members.length} submitted</p>
      <ul className="poll-tally">
        {members.map((member) => (
          <li key={member.user_id}>
            <strong>{member.display_name}</strong>
            <span>{agreementLabel(member.agreement_with_ai)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
