# Fixtures · Test cases

[Setup, methods and evidence](../../README.md) · [Traceability](../../coverage.md)

## TC-SEED

P0 · EP · Not run · UC-04

**Setup and procedure** — Preload two synthetic examinations with distinct ordering doctors. Import in reverse order. Match both summaries by examination ID. A third unknown ID must never inherit either record.

**Expected results**

- **DR-03** — The system shall obtain the clinical context shown to the radiologist and the ordering stroke physician of each study from the DICOM header of the study. For NIfTI volumes sent by the PACS simulator, the system shall obtain the clinical context, the case summary, and the ordering stroke physician from records preloaded in the system database for that examination.
