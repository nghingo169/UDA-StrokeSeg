# Dual Gate · Test cases

[Setup, methods and evidence](../../README.md) · [Traceability](../../coverage.md)

## TC-GATE

P0 · DT · Not run · UC-39

**Setup and procedure** — For a ready candidate reset approvals between runs. Try neither approval, clinical only, technical only and both for the same version. Under the dual-gate profile only the last enables it. Repeating one approval or mixing versions cannot substitute for both.

**Expected results**

- **FR-08** — The system shall enforce role-based access control at the service boundary for every operation on case data, deny by default, and record each denied attempt as an audit event.
- **FR-76** — The system shall run a readiness check before the IT administrator enables a model version, and shall record the enabled version, the actor, and the time.
