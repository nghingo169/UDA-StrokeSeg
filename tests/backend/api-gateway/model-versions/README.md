# Model Versions · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-MODEL

P0 · ST · Not run · UC-36, UC-37, UC-38, UC-39

**Setup and procedure** — Import candidate V2 alongside active V1. Compare list and detail. Fail readiness then pass it and approve V2. Roll back to V1 through the same gate. Check a single active version and unchanged model ID on historical studies.

**Expected results**

- **FR-75** — The system shall register an imported model package as inactive after verifying its checksum.
- **FR-76** — The system shall run a readiness check before the IT administrator enables a model version, and shall record the enabled version, the actor, and the time.
- **FR-77** — The system shall treat enabling an older registered version as a rollback, leaving the provenance of every earlier report unchanged.
- **FR-84** — The system shall list the registered model versions with their status and import date, shall show for a selected version its metadata, validation metrics, and enable/disable history, and shall keep the AI service off when no version is registered.
