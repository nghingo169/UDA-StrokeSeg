import type { Ref } from "react";
import { reader, signed, type Department, type Study } from "./department";

export type ReassignmentDraft = {
  reader: string;
  reason: string;
};

type Props = {
  study: Study;
  roster: Department["data"]["roster"];
  initial?: ReassignmentDraft;
};

export function ReassignmentPanel({
  study,
  roster,
  formRef,
  onReview,
}: Omit<Props, "initial"> & {
  formRef: Ref<HTMLFormElement>;
  onReview: (draft: ReassignmentDraft) => void;
}) {
  if (signed(study)) return null;
  return (
    <form
      ref={formRef}
      className="hd-case-reassign"
      aria-label="Reassign case"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        // The dialog validates and submits. Opening it never writes the study.
        const values = new FormData(event.currentTarget);
        onReview({
          reader: String(values.get("reader") ?? ""),
          reason: String(values.get("reason") ?? ""),
        });
      }}
    >
      <h3>Reassign case</h3>
      <p>Allowed only before sign-off. Drafts and mask revisions are kept.</p>
      <ReaderSelect study={study} roster={roster} />
      <textarea
        name="reason"
        aria-label="Reason for reassignment"
        placeholder="Reason for reassignment"
      />
      <p>Both radiologists are notified.</p>
      <button type="submit" className="rad-primary" aria-haspopup="dialog">
        Reassign case
      </button>
    </form>
  );
}

export function ReaderSelect({ study, roster, initial }: Props) {
  const eligible = roster.filter(
    (doctor) =>
      doctor.name !== reader(study) &&
      (!doctor.role || doctor.role === "Radiologist") &&
      ["Active", "On shift"].includes(doctor.status),
  );
  const initialReader = eligible.some((doctor) => doctor.name === initial?.reader)
    ? initial?.reader
    : "";

  return (
    <label className="hd-reader-field">
      <select required aria-label="New radiologist" name="reader" defaultValue={initialReader}>
        <option value="">Choose a radiologist</option>
        {eligible.map((doctor) => (
          <option key={doctor.staffId} value={doctor.name}>
            {doctor.name} · {doctor.openCases} open
          </option>
        ))}
      </select>
    </label>
  );
}
