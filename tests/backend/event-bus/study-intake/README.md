# Study Intake · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-INTAKE

P0 · EP · Not run · UC-04

**Setup and procedure** — Submit one complete triplet twice under the same UID, ADC alone under another UID and one mismatched affine. Inspect queue and rejection reasons. Expect one eligible study and zero inference jobs for invalid studies.

**Expected results**

- **FR-15** — The system shall validate each received study for modality completeness, single-examination consistency, spatial units, orientation, geometry, and image dimensions before any inference is attempted. A study that still lacks a series when the configured waiting period ends fails validation.
- **FR-16** — The system shall send only studies that pass validation to inference, and show a study that fails validation in the assigned radiologist's worklist with a failed QC status and the specific failed check.
