# Circuit Breaker · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-BREAK

P0 · ST · Not run · UC-40

**Setup and procedure** — Suspend before receipt, ingest a valid study and resume after it reaches manual review. Expect no silent retroactive inference or overwritten manual findings. Check one new study processes after recovery.

**Expected results**

- **FR-74** — The system shall send new studies to reading without AI while the AI service is off.
