# Audit Logs · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-AUDIT

P0 · ST · Not run · UC-32

**Setup and procedure** — Process one valid and one invalid study. Sign the valid one. Filter by signer, event and a time window excluding the signature, then include it. Compare event order and fields to the trace. Attempt deletion of a disposable event (expect 405 and unchanged count).

**Expected results**

- **FR-09** — The system shall record the actor, role, timestamp, reason, and version references for every case-state transition, namely received, processing, failed, awaiting review, and signed-off.
- **FR-10** — The system shall present the IT administrator with the read-only history of a case and the system audit log, filterable by user, event, and time, and shall not permit alteration or deletion of audit events.
