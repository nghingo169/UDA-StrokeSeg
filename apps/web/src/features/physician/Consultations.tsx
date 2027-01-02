import { StatusChip } from "../shared/StatusChip";
import { RequestDrawer } from "../consultation/RequestConsultationDialog";
import { ConsultationDesk } from "../consultation/ConsultationDesk";
import { ConsultationStatusLabel } from "@/types/consultation.types";

import { closed, invited, type Desk, type Session } from "./model";
export function RequestDialog({
  desk,
  initial,
  close,
}: {
  desk: Desk;
  initial: string;
  close: () => void;
}) {
  const studies = [
    ...desk.signed,
    ...desk.waiting.filter((s) => (s.priority ?? s.status) === "Critical"),
  ];
  return (
    <RequestDrawer
      props={{ studies, role: "physician", notify: desk.notify }}
      initial={initial}
      close={close}
      created={(s) => {
        desk.notify(
          s.reopened
            ? "Existing consultation opened"
            : s.status === "ASSIGNED"
              ? "Emergency consultation assigned."
              : "Consultation requested. Awaiting chair assignment.",
        );
        desk.refresh();
        desk.consult(s);
        close();
      }}
    />
  );
}
type Props = { desk: Desk; s: Session };
export function SessionActions({ desk, s }: Props) {
  if (s.invitation_status)
    return (
      <div className="ph-actions">
        <button onClick={() => desk.consult(s)}>View invitation</button>
      </div>
    );
  const study = desk.signed.find((item) => item.id === s.study_id);
  return (
    <div className="ph-actions">
      <button
        className="ph-primary"
        onClick={() => (s.status === "LIVE" || closed(s) ? desk.join(s) : desk.consult(s))}
      >
        {closed(s)
          ? "View minutes"
          : s.status === "LIVE"
            ? "Join meeting"
            : s.status === "PENDING_ASSIGNMENT"
              ? "View request"
              : "View details"}
      </button>
      <button disabled={!study} onClick={() => study && desk.open(study)}>
        Open MRI study
      </button>
    </div>
  );
}
export function Badge({ s, desk }: Props) {
  const pending = invited(s, desk.profile);
  const label = pending ? "Invitation" : s.status === "FINALIZED" ? "Finalized" : ConsultationStatusLabel(s.status);
  return <StatusChip label={label} tone={pending ? "warn" : s.status === "LIVE" ? "good" : "neutral"}
    className={pending ? "ph-pending" : s.status === "LIVE" ? "ph-good" : "ph-tag"} />;
}
export function Consultations({
  studiesLoading, studiesError, retryStudies,
  error,
  desk,
  selected,
}: {
  desk: Desk;
  studiesLoading: boolean;
  studiesError: boolean;
  retryStudies: () => void;
  error: string;
  selected: string;
  select: (id: string) => void;
}) {
  const studies = [
    ...desk.signed,
    ...desk.waiting.filter((s) => (s.priority ?? s.status) === "Critical"),
  ];
  return (
    <ConsultationDesk
      role="physician"
      initialId={selected}
      profile={desk.profile}
      studies={studies}
      sessions={desk.sessions}
      loading={false}
      error={error}
      retry={desk.refresh}
      studiesLoading={studiesLoading}
      studiesError={studiesError}
      retryStudies={retryStudies}
      notify={desk.notify}
      created={desk.refresh}
      openStudy={(id) => {
        const s = studies.find((s) => s.id === id);
        if (s?.released) desk.open(s);
        else desk.go("Patient worklist");
      }}
      openRoom={(id) => {
        const s = desk.sessions.find((s) => s.id === id);
        if (s) desk.join(s);
      }}
    />
  );
}
