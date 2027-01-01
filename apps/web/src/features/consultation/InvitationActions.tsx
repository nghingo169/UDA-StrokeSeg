import { useState } from "react";
import { respondToInvitation } from "../../services/workspaceApi";
import type { Consultationession as Session } from "../../types/consultation.types";

export function InvitationActions({
  session,
  refresh,
}: {
  session: Session;
  refresh: (result: Session) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function respond(decision: "accept" | "decline") {
    setBusy(true);
    setError("");
    try {
      const result = await respondToInvitation(session.id, decision);
      refresh(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not record the response.");
    } finally {
      setBusy(false);
    }
  }
  if (session.invitation_status !== "pending") return null;
  if (!["ASSIGNED", "SCHEDULED", "WAITING", "LIVE"].includes(session.status)) {
    return <span>Invitation closed</span>;
  }
  return (
    <>
      <button type="button" disabled={busy} onClick={() => respond("decline")}>
        Decline
      </button>
      <button
        className="desk-primary"
        type="button"
        disabled={busy}
        onClick={() => respond("accept")}
      >
        Accept invitation
      </button>
      {error && <span role="alert">{error}</span>}
    </>
  );
}
