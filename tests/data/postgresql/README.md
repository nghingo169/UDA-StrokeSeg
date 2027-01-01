# Postgresql · Test cases

[Setup, methods and evidence](../../README.md) · [Traceability](../../coverage.md)

## TC-RESTORE

P0 · ST · Not run · UC-42

**Setup and procedure** — Back up a signed case and a revised draft. Simulate loss on an isolated clone. Observe backup status, last successful time and failed backup alert. Restore to a clean schema and object store. Verify hashes, history and foreign keys. Time from loss to verified recovery and calculate age of newest recovered write.

**Expected results**

- **FR-79** — The system shall back up case records, original received series, masks, reports, and audit records, and shall support restoration of that backup to a verified state.
- **NFR-04** — After a failure, the system shall be restorable from a backup with a recovery point objective of at most 24 hours and a recovery time objective of at most 4 hours.
