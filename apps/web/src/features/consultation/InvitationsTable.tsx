import { InvitationActions } from "./InvitationActions";
import type { Consultationession as Session } from "../../types/consultation.types";
import "./invitations.css";

export type InvitationStatus = "pending" | "accepted" | "declined" | "expired" | "withdrawn";

export type InvitationRow = {
  session: Session;
  status: InvitationStatus;
  invitedBy: string;
  caseLabel?: string; // "STU-2026-0031 · Lê Quang Huy", chỉ dùng khi đã accept
};

const label: Record<InvitationStatus, string> = {
  pending: "Pending",
  accepted: "Accepted",
  declined: "Declined",
  expired: "Expired",
  withdrawn: "Withdrawn",
};

const day = (value?: string | null) =>
  value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleDateString("en-GB") : "—";

export function InvitationsTable({
  rows,
  highlightedId,
  refresh,
  join,
  open,
}: {
  rows: InvitationRow[];
  highlightedId?: string;
  refresh: (session: Session) => void;
  join: (session: Session) => void;
  open: (session: Session) => void;
}) {
  if (!rows.length) return <p className="cx-inv-note">No invitations yet.</p>;
  return (
    <>
      <div className="cx-inv-wrap">
        <table className="cx-inv">
          <thead>
            <tr>
              <th>Consultation</th>
              <th>Invited by</th>
              <th>Form</th>
              <th>Scheduled</th>
              <th>Invitation</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ session: s, status, invitedBy, caseLabel }) => (
              <tr key={s.id} data-active={s.id === highlightedId}>
                <td>
                  <strong>{s.id}</strong>
                  <small>
                    {status === "accepted" ? caseLabel : "Case details open after you accept"}
                  </small>
                </td>
                <td>{invitedBy}</td>
                <td>{s.consultation_form || "—"}</td>
                <td>{day(s.scheduled_at)}</td>
                <td>
                  <span className="cx-inv-badge" data-status={status}>{label[status]}</span>
                </td>
                <td className="cx-inv-actions">
                  <button type="button" onClick={() => open(s)}>Details</button>
                  {status === "pending" && <InvitationActions session={s} refresh={refresh} />}
                  {status === "accepted" && ["WAITING", "LIVE"].includes(s.status) && (
                    <button type="button" className="desk-primary" onClick={() => join(s)}>
                      Join meeting
                    </button>
                  )}
                  {status === "expired" && <span>Invitation expired</span>}
                  {status === "withdrawn" && <span>Invitation withdrawn</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="cx-inv-note">
        You only see the invitation details until you accept. Images, members and discussion stay hidden.
      </p>
    </>
  );
}