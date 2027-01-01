# Operations · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-OFF

P0 · ST · Not run · UC-40

**Setup and procedure** — IT disables the active version with blank then stated reason. Send a valid triplet and an incomplete one while off. Only the valid case reaches manual review. Restore service and check processing on a fresh study.

**Expected results**

- **FR-73** — The system shall allow the IT administrator to disable the active model version with a stated reason, and shall reject a disable without a reason.
- **FR-74** — The system shall send new studies to reading without AI while the AI service is off.

## TC-OPS

P1 · EP · Not run · UC-30, UC-31

**Setup and procedure** — Seed one validation error, one processing failure and a user issue. Compare IT metrics, active version, failure reasons and aggregate edit counts to fixtures. Inspect response for images or clinical text. Repeat statistics request as non-IT.

**Expected results**

- **FR-78** — The system shall present the IT administrator with resource use, service status, and response times, and shall raise an alert when a value exceeds its threshold.
- **FR-83** — The system shall present the IT administrator with the active model version and the processing queue, without showing patient images; shall raise an alert when a job exceeds 180 seconds; and shall allow the IT administrator to record the cause of a failed job.
- **FR-88** — The system shall present the IT administrator with the failed jobs, including studies that failed validation, with their failure reasons, and the radiologists' AI feedback, without showing patient images.
- **FR-94** — The system shall present the IT administrator with aggregate counts of suggestions by edit level, template version, and model version, without clinical text or patient identifiers.
