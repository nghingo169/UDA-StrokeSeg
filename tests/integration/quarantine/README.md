# Quarantine · Test cases

[Setup, methods and evidence](../../README.md) · [Traceability](../../coverage.md)

## TC-QC

P0 · ST · Not run · UC-41

**Setup and procedure** — Submit an unreadable ADC. Inspect the failed job as IT. Reprocess unchanged, then supply a valid replacement and retry. Verify original hash and failure history survive and only the corrected study reaches inference once.

**Expected results**

- **FR-15** — The system shall validate each received study for modality completeness, single-examination consistency, spatial units, orientation, geometry, and image dimensions before any inference is attempted. A study that still lacks a series when the configured waiting period ends fails validation.
- **FR-16** — The system shall send only studies that pass validation to inference, and show a study that fails validation in the assigned radiologist's worklist with a failed QC status and the specific failed check.
- **FR-88** — The system shall present the IT administrator with the failed jobs, including studies that failed validation, with their failure reasons, and the radiologists' AI feedback, without showing patient images.
- **NFR-01** — The system shall preserve the original received study and its processing status when an inference or processing failure occurs.
